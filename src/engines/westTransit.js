import { getState, refreshHoraryNow, subscribe, updateTimeConfig } from '../core/state.js';
import {
  HOUSE_SYSTEMS,
  PLANET_META,
  computeCrossAspects,
  computeWesternChart,
  formatDMS,
  getHouseSystemName,
  planetLabel,
  resolveHousePlacement,
} from './westAstroCore.js';

const TRANSIT_MOVERS = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
  'Chiron',
  'TrueNode',
  'SouthNode',
  'MeanLilith',
];

const NATAL_BODY_LIST = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
  'Chiron',
  'TrueNode',
  'SouthNode',
  'MeanLilith',
];

function formatExactEta(orbDeg, speedLon, isApplying) {
  const absSpd = Math.abs(speedLon || 0);
  if (absSpd < 1e-5) return '정체(유 상태)';
  const days = orbDeg / absSpd;
  const tag = isApplying ? '정점까지 약' : '정점 통과 후 약';
  if (days < 1) {
    return `${tag} ${(days * 24).toFixed(1)}시간`;
  }
  return `${tag} ${days.toFixed(1)}일`;
}

let detachSlotSync = null;

export const westTransitEngine = {
  defaultOptions: {
    houseSystem: 'P',
    maxOrbDeg: 3.0,
    includeMinorAspects: false,
  },

  renderControls(container, options, updateOptions) {
    if (detachSlotSync) {
      detachSlotSync();
      detachSlotSync = null;
    }

    const houseSystem = options.houseSystem || 'P';
    const maxOrbDeg = Number.isFinite(Number(options.maxOrbDeg)) ? Number(options.maxOrbDeg) : 3.0;
    const includeMinorAspects = Boolean(options.includeMinorAspects);
    const appState = getState();

    const wrapper = document.createElement('div');
    wrapper.className = 'slot-panel';
    wrapper.innerHTML = `
      <div class="slot-header">
        <span class="slot-title">[서양 트랜짓(Western Transit) 교차 설정 — 출생(Natal) 대비 점사/트랜짓 시각(Horary) 비교]</span>
        <button type="button" class="btn-mono" data-action="transit-now">
          [⏱️ 트랜짓 시각 Now 즉시 갱신]
        </button>
      </div>
      <div class="slot-row" style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
        <label class="field-inline">
          <span class="field-tag">트랜짓 일자/시각:</span>
          <input type="date" class="input-mono" data-field="transitDate" value="${appState.horary.date}" step="1" />
          <input type="time" class="input-mono" data-field="transitTime" value="${appState.horary.time}" step="1" />
        </label>
        <label class="field-inline">
          <span class="field-tag">네이탈 하우스:</span>
          <select class="input-mono" data-field="houseSystem">
            ${HOUSE_SYSTEMS.map(
              (h) =>
                `<option value="${h.code}" ${houseSystem === h.code ? 'selected' : ''}>${h.label}</option>`
            ).join('')}
          </select>
        </label>
        <label class="field-inline">
          <span class="field-tag">교차 오브 한계(°):</span>
          <input
            type="number"
            class="input-mono"
            style="width:72px;"
            step="0.5"
            min="0.5"
            max="8"
            data-field="maxOrbDeg"
            value="${maxOrbDeg}"
          />
        </label>
        <label class="checkbox-square">
          <input type="checkbox" data-field="includeMinorAspects" ${includeMinorAspects ? 'checked' : ''} />
          <span>마이너 각(30°·45°·135°·150°) 포함</span>
        </label>
      </div>
    `;

    const dateEl = wrapper.querySelector('[data-field="transitDate"]');
    const timeEl = wrapper.querySelector('[data-field="transitTime"]');

    detachSlotSync = subscribe((nextState) => {
      if (!wrapper.isConnected) {
        if (detachSlotSync) {
          detachSlotSync();
          detachSlotSync = null;
        }
        return;
      }
      if (document.activeElement !== dateEl && dateEl.value !== nextState.horary.date) {
        dateEl.value = nextState.horary.date;
      }
      if (document.activeElement !== timeEl && timeEl.value !== nextState.horary.time) {
        timeEl.value = nextState.horary.time;
      }
    });

    wrapper.querySelector('[data-action="transit-now"]').addEventListener('click', () => {
      refreshHoraryNow();
    });

    dateEl.addEventListener('change', (e) => {
      if (e.target.value) {
        updateTimeConfig({ horary: { date: e.target.value } });
      }
    });

    timeEl.addEventListener('change', (e) => {
      if (e.target.value) {
        const val = e.target.value.length === 5 ? `${e.target.value}:00` : e.target.value;
        updateTimeConfig({ horary: { time: val } });
      }
    });

    wrapper.querySelector('[data-field="houseSystem"]').addEventListener('change', (e) => {
      updateOptions({ houseSystem: e.target.value });
    });

    wrapper.querySelector('[data-field="maxOrbDeg"]').addEventListener('change', (e) => {
      const v = Number(e.target.value);
      if (Number.isFinite(v) && v > 0) {
        updateOptions({ maxOrbDeg: Math.max(0.5, Math.min(8, v)) });
      }
    });

    wrapper.querySelector('[data-field="includeMinorAspects"]').addEventListener('change', (e) => {
      updateOptions({ includeMinorAspects: e.target.checked });
    });

    container.appendChild(wrapper);
  },

  async compute(ctx) {
    const natalSolar = ctx.natalSolar;
    const transitSolar = ctx.horarySolar;
    const houseSystem = ctx.options?.houseSystem || 'P';
    const maxOrbDeg = Number.isFinite(Number(ctx.options?.maxOrbDeg))
      ? Number(ctx.options.maxOrbDeg)
      : 3.0;
    const includeMinorAspects = Boolean(ctx.options?.includeMinorAspects);

    const [natalChart, transitChart] = await Promise.all([
      computeWesternChart({
        utcDate: natalSolar.utcDate,
        latitude: ctx.geo.latitude,
        longitude: ctx.geo.longitude,
        utcOffset: ctx.geo.utcOffset,
        houseSystem,
      }),
      computeWesternChart({
        utcDate: transitSolar.utcDate,
        latitude: ctx.geo.latitude,
        longitude: ctx.geo.longitude,
        utcOffset: ctx.geo.utcOffset,
        houseSystem,
      }),
    ]);

    // Build Natal Target Points (All Natal Planets/Points + 4 Angles + Natal PoF)
    const natalTargets = [];
    for (const id of NATAL_BODY_LIST) {
      const nb = natalChart.bodies[id];
      if (!nb) continue;
      natalTargets.push({
        id,
        label: `Natal ${planetLabel(id)}`,
        shortDetail: `${nb.zodiac.compactLabel}, 네이탈 ${nb.houseInfo.house}H${nb.isRetrograde ? ', Rx' : ''}`,
        longitude: nb.longitude,
        meta: nb.meta,
      });
    }

    natalTargets.push(
      {
        id: 'ASC',
        label: 'Natal ASC(상승점 / 1H Cusp)',
        shortDetail: `${natalChart.angles.ASC.compactLabel}`,
        longitude: natalChart.houses.asc,
        meta: { moiety: 3 },
      },
      {
        id: 'MC',
        label: 'Natal MC(중천점 / 10H Cusp)',
        shortDetail: `${natalChart.angles.MC.compactLabel}`,
        longitude: natalChart.houses.mc,
        meta: { moiety: 3 },
      },
      {
        id: 'DSC',
        label: 'Natal DSC(하강점 / 7H Cusp)',
        shortDetail: `${natalChart.angles.DSC.compactLabel}`,
        longitude: natalChart.houses.dsc,
        meta: { moiety: 3 },
      },
      {
        id: 'IC',
        label: 'Natal IC(천저점 / 4H Cusp)',
        shortDetail: `${natalChart.angles.IC.compactLabel}`,
        longitude: natalChart.houses.ic,
        meta: { moiety: 3 },
      },
      {
        id: 'PoF',
        label: 'Natal Part of Fortune(포르투나)',
        shortDetail: `${natalChart.partOfFortune.zodiac.compactLabel}, 네이탈 ${natalChart.partOfFortune.houseInfo.house}H`,
        longitude: natalChart.partOfFortune.longitude,
        meta: { moiety: 2 },
      }
    );

    const transitBodiesWithNatalHouse = [];
    for (const id of TRANSIT_MOVERS) {
      const tb = transitChart.bodies[id];
      if (!tb) continue;
      const inNatalHouse = resolveHousePlacement(
        tb.longitude,
        natalChart.houses.cusps,
        natalChart.houses.system
      );
      transitBodiesWithNatalHouse.push({
        ...tb,
        inNatalHouse,
      });
    }

    const crossAspects = computeCrossAspects(transitBodiesWithNatalHouse, natalTargets, {
      maxOrbDeg,
      includeMinor: includeMinorAspects,
    });

    const questionStr = String(ctx.prompt?.question || '').trim() || '(미입력)';

    const lines = [
      `[14] 서양 트랜짓 점성술 (西洋運勢占星 / Western Transits to Natal)`,
      `- 질문/주제: ${questionStr}`,
      `- 성별 및 관측 지점: ${ctx.genderLabel} | ${ctx.geo.label} (${ctx.geo.latitude.toFixed(4)}°, ${ctx.geo.longitude.toFixed(4)}°, ${natalSolar.formatted.utcOffsetLabel})`,
      `- 황도 및 하우스 시스템: Tropical Zodiac (회귀황도) / ${getHouseSystemName(houseSystem)} Houses (천문엔진: ${natalChart.sweActive ? 'Swiss Ephemeris WASM' : 'Astronomy Engine DE405'})`,
      `- 출생 시각 (Natal): 현지 표준시 ${natalSolar.formatted.civil} | UTC ${natalSolar.utcDate.toISOString()}`,
      `- 트랜짓 시각 (Transit): 현지 표준시 ${transitSolar.formatted.civil} | UTC ${transitSolar.utcDate.toISOString()}`,
      ``,
      `[상단: 네이탈 차트(Natal Chart) 기준 요약]`,
      `- 네이탈 섹트 (Sect): ${natalChart.sectLabel}`,
      `- 네이탈 4앵글: ASC ${natalChart.angles.ASC.fullLabel} (로드: ${planetLabel(natalChart.houseDetails[0].lord)}) | MC ${natalChart.angles.MC.fullLabel} (로드: ${planetLabel(natalChart.houseDetails[9].lord)}) | DSC ${natalChart.angles.DSC.fullLabel} | IC ${natalChart.angles.IC.fullLabel}`,
      `- 네이탈 포르투나 (Part of Fortune): ${natalChart.partOfFortune.zodiac.fullLabel} (${natalChart.partOfFortune.houseInfo.label}, 디스포지터: ${planetLabel(natalChart.partOfFortune.dispositor)})`,
      `- 네이탈 1H ~ 12H 하우스 커스프:`,
    ];

    for (const h of natalChart.houseDetails) {
      lines.push(
        `  · 네이탈 ${String(h.house).padStart(2, '0')}H 커스프: ${h.zodiac.fullLabel} (고전로드: ${PLANET_META[h.lord].ko} / 현대로드: ${PLANET_META[h.modernRuler].ko})`
      );
    }

    lines.push(`- 네이탈 천체 정밀 위치 요약:`);
    for (const id of NATAL_BODY_LIST) {
      const nb = natalChart.bodies[id];
      if (!nb) continue;
      const digInfo = nb.dignity.isClassical ? ` | 품위: ${nb.dignity.summary}` : '';
      lines.push(
        `  · Natal ${planetLabel(id)}: ${nb.zodiac.fullLabel} (네이탈 ${nb.houseInfo.label}) | ${nb.motionDir} (${nb.speedFormatted})${digInfo}`
      );
    }

    lines.push(``);
    lines.push(`[하단 1: 트랜짓 행성(Transit Planets) 정밀 도수 및 네이탈 하우스 통과 위치]`);
    for (const tb of transitBodiesWithNatalHouse) {
      const digPart = tb.dignity.isClassical ? ` | 현 위치 품위: ${tb.dignity.summary}` : '';
      lines.push(
        `- Transit ${planetLabel(tb.id)}: ${tb.zodiac.fullLabel} (황위 ${formatDMS(tb.latitude, true)}) | 네이탈 통과 하우스: [네이탈 ${tb.inNatalHouse.label}] | ${tb.motionDir}, 일일속도 ${tb.speedFormatted}, ${tb.speedTempo} | 태양관계: ${tb.solarCond.code}${digPart}`
      );
    }

    lines.push(``);
    lines.push(
      `[하단 2: 트랜짓 행성 ↔ 네이탈 행성/앵글 모든 교차 애스펙트 (오브 ${maxOrbDeg.toFixed(1)}° 이내 전수 — 총 ${crossAspects.length}개)]`
    );

    if (crossAspects.length === 0) {
      lines.push(`- 설정 오브(${maxOrbDeg.toFixed(1)}°) 이내 형성된 트랜짓-네이탈 교차 애스펙트 없음`);
    } else {
      for (const hit of crossAspects) {
        const etaStr = formatExactEta(hit.orb, hit.transit.speedLon, hit.isApplying);
        lines.push(
          `- Transit ${planetLabel(hit.transit.id)} [${hit.transit.zodiac.compactLabel}, 네이탈 ${hit.transit.inNatalHouse.house}H 통과, ${hit.transit.isRetrograde ? 'Rx' : 'Direct'}] ${hit.aspect.symbol} ${hit.natal.label} [${hit.natal.shortDetail}] | ${hit.aspect.name}(${hit.aspect.ko} ${hit.aspect.angle}°) | 오브 ${hit.orbFormatted} | ${hit.phaseKo} (${etaStr})`
        );
      }
    }

    return lines.join('\n');
  },
};
