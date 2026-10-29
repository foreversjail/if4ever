import {
  ASPECT_TYPES,
  CLASSICAL_SEVEN,
  HOUSE_SYSTEMS,
  PLANET_META,
  analyzeAntisciaContacts,
  analyzeFixedStarConjunctions,
  analyzeMoonTrajectory,
  analyzeReceptions,
  computeChartAspects,
  computeCrossAspects,
  computeWesternChart,
  formatDMS,
  formatSiderealHMS,
  getHouseSystemName,
  planetLabel,
} from './westAstroCore.js';

const TEN_PLANETS = [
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
];

const EXTRA_POINTS = ['Chiron', 'TrueNode', 'SouthNode', 'MeanNode', 'MeanLilith'];

function formatDegreeRulersCompact(rulers, isDiurnal) {
  const dom = PLANET_META[rulers.domicileRuler]?.ko || rulers.domicileRuler;
  const mod = PLANET_META[rulers.sign.modernRuler]?.ko || rulers.sign.modernRuler;
  const exa = rulers.exaltationRuler
    ? `${PLANET_META[rulers.exaltationRuler].ko}(${rulers.exaltationExactDeg}°)`
    : '없음';
  const tDay = PLANET_META[rulers.triplicity.day].ko;
  const tNight = PLANET_META[rulers.triplicity.night].ko;
  const tPart = PLANET_META[rulers.triplicity.participating].ko;
  const term = `${PLANET_META[rulers.term.ruler].ko}(${rulers.term.startDeg}°~${rulers.term.endDeg}°)`;
  const face = `${PLANET_META[rulers.face.ruler].ko}(${rulers.face.startDeg}°~${rulers.face.endDeg}°)`;

  return `도수지배: 고전룰러=${dom}(현대=${mod}), 엑절=${exa}, 삼궁=[낮:${tDay}·밤:${tNight}·참여:${tPart}${isDiurnal ? ' · 주간적용' : ' · 야간적용'}], 텀=${term}, 페이스=${face}`;
}

function analyzeElementsAndModalities(chart) {
  const elements = {
    Fire: [],
    Earth: [],
    Air: [],
    Water: [],
  };
  const modalities = {
    Cardinal: [],
    Fixed: [],
    Mutable: [],
  };

  for (const id of TEN_PLANETS) {
    const b = chart.bodies[id];
    if (!b) continue;
    const tag = `${PLANET_META[id].ko}(${b.zodiac.sign.symbol})`;
    elements[b.zodiac.sign.element].push(tag);
    modalities[b.zodiac.sign.modality].push(tag);
  }

  // Also track ASC & MC separately for full context
  const ascSign = chart.angles.ASC.sign;
  const mcSign = chart.angles.MC.sign;

  const polarityYang = elements.Fire.length + elements.Air.length;
  const polarityYin = elements.Earth.length + elements.Water.length;

  // Hemisphere distribution (10 planets)
  let aboveHorizon = 0; // Houses 7~12
  let belowHorizon = 0; // Houses 1~6
  let eastern = 0; // Houses 10, 11, 12, 1, 2, 3
  let western = 0; // Houses 4, 5, 6, 7, 8, 9

  for (const id of TEN_PLANETS) {
    const h = chart.bodies[id]?.houseInfo?.house || 1;
    if (h >= 7 && h <= 12) aboveHorizon += 1;
    else belowHorizon += 1;
    if ([10, 11, 12, 1, 2, 3].includes(h)) eastern += 1;
    else western += 1;
  }

  return {
    elements,
    modalities,
    ascElementMod: `ASC ${ascSign.ko}[${ascSign.elementKo}·${ascSign.modalityKo}]`,
    mcElementMod: `MC ${mcSign.ko}[${mcSign.elementKo}·${mcSign.modalityKo}]`,
    polarityYang,
    polarityYin,
    hemispheres: { aboveHorizon, belowHorizon, eastern, western },
  };
}

export const westNatalEngine = {
  defaultOptions: {
    houseSystem: 'P',
    includeMinorAspects: true,
  },

  renderControls(container, options, updateOptions) {
    const houseSystem = options.houseSystem || 'P';
    const includeMinorAspects = options.includeMinorAspects !== false;

    const wrapper = document.createElement('div');
    wrapper.className = 'slot-panel';
    wrapper.innerHTML = `
      <div class="slot-header">
        <span class="slot-title">[서양 네이탈(Western Natal) 차트 설정 — 기본값: Placidus · Tropical 황도]</span>
      </div>
      <div class="slot-row" style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
        <label class="field-inline">
          <span class="field-tag">하우스 시스템:</span>
          <select class="input-mono" data-field="houseSystem">
            ${HOUSE_SYSTEMS.map(
              (h) =>
                `<option value="${h.code}" ${houseSystem === h.code ? 'selected' : ''}>${h.label}</option>`
            ).join('')}
          </select>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" data-field="includeMinorAspects" ${includeMinorAspects ? 'checked' : ''} />
          <span>마이너 애스펙트 (30°·45°·135°·150°) 전수 출력 포함</span>
        </label>
      </div>
    `;

    wrapper.querySelector('[data-field="houseSystem"]').addEventListener('change', (e) => {
      updateOptions({ houseSystem: e.target.value });
    });

    wrapper.querySelector('[data-field="includeMinorAspects"]').addEventListener('change', (e) => {
      updateOptions({ includeMinorAspects: e.target.checked });
    });

    container.appendChild(wrapper);
  },

  async compute(ctx) {
    const s = ctx.natalSolar;
    const houseSystem = ctx.options?.houseSystem || 'P';
    const includeMinorAspects = ctx.options?.includeMinorAspects !== false;

    const chart = await computeWesternChart({
      utcDate: s.utcDate,
      latitude: ctx.geo.latitude,
      longitude: ctx.geo.longitude,
      utcOffset: ctx.geo.utcOffset,
      houseSystem,
    });

    const dist = analyzeElementsAndModalities(chart);
    const moonTraj = analyzeMoonTrajectory(chart);
    const receptions = analyzeReceptions(chart);
    const antisciaContacts = analyzeAntisciaContacts(chart, 1.5);
    const fixedStarHits = await analyzeFixedStarConjunctions(chart, 1.5);

    // Aspects among 10 Planets + Chiron + TrueNode + MeanLilith
    const aspectBodyIds = [
      ...TEN_PLANETS,
      ...['Chiron', 'TrueNode', 'MeanLilith'].filter((id) => Boolean(chart.bodies[id])),
    ];
    const allBodyAspects = computeChartAspects(chart.bodies, aspectBodyIds, {
      includeMinor: includeMinorAspects,
      useMoietyMax: false,
    });
    const majorBodyAspects = allBodyAspects.filter((a) => a.aspect.major);
    const minorBodyAspects = allBodyAspects.filter((a) => !a.aspect.major);

    // Aspects from 10 Planets + Chiron to Angles (ASC, MC) & Part of Fortune
    const anglePointTargets = [
      { id: 'ASC', label: 'ASC(상승점)', longitude: chart.houses.asc },
      { id: 'MC', label: 'MC(중천점)', longitude: chart.houses.mc },
      { id: 'PoF', label: 'Part of Fortune(포르투나)', longitude: chart.partOfFortune.longitude },
    ];
    const angleAspects = computeCrossAspects(
      TEN_PLANETS.concat(chart.bodies.Chiron ? ['Chiron'] : []).map((id) => chart.bodies[id]),
      anglePointTargets,
      { maxOrbDeg: 5.0, includeMinor: includeMinorAspects }
    );

    const questionStr = String(ctx.prompt?.question || '').trim() || '(미입력)';

    const lines = [
      `[13] 서양 네이탈 점성술 (西洋占星術 / Western Natal Astrology)`,
      `- 질문/주제: ${questionStr}`,
      `- 성별: ${ctx.genderLabel}`,
      `- 출생 시각 (현지 표준시): ${s.formatted.civil} (${s.formatted.utcOffsetLabel}, 출생지: ${ctx.geo.label})`,
      `- 출생 시각 (UTC): ${s.utcDate.toISOString()} (JD ${chart.jdUt.toFixed(6)} UT / 진태양시 참고: ${s.formatted.trueSolar})`,
      `- 위도 / 경도: ${ctx.geo.latitude.toFixed(4)}° (${ctx.geo.latitude >= 0 ? 'N' : 'S'}), ${ctx.geo.longitude.toFixed(4)}° (${ctx.geo.longitude >= 0 ? 'E' : 'W'})`,
      `- 항성시 (Sidereal Time): GAST ${formatSiderealHMS(chart.gastHours)} / LAST ${formatSiderealHMS(chart.lastHours)} (RAMC ${formatDMS(chart.ramcDeg)} | 황도경사각 ε = ${formatDMS(chart.trueObliquity)})`,
      `- 황도 및 하우스 시스템: Tropical Zodiac (회귀황도) / ${getHouseSystemName(houseSystem)} Houses (천문엔진: ${chart.sweActive ? 'Swiss Ephemeris WASM' : 'Astronomy Engine DE405'})`,
      `- 차트 섹트 (Sect) 및 달 위상: ${chart.sectLabel} | 달 위상: ${moonTraj.phaseName} (이각 ${formatDMS(moonTraj.elongation)}, 조도 ${moonTraj.illuminationPct.toFixed(1)}%)`,
      ``,
      `[4원소(Elements) · 3양식(Modalities) · 반구 분포 (10행성 기준)]`,
      `- 불(Fire): ${dist.elements.Fire.length}개 [${dist.elements.Fire.join(', ') || '없음'}]`,
      `- 땅(Earth): ${dist.elements.Earth.length}개 [${dist.elements.Earth.join(', ') || '없음'}]`,
      `- 공기(Air): ${dist.elements.Air.length}개 [${dist.elements.Air.join(', ') || '없음'}]`,
      `- 물(Water): ${dist.elements.Water.length}개 [${dist.elements.Water.join(', ') || '없음'}]`,
      `- 활동궁(Cardinal): ${dist.modalities.Cardinal.length}개 [${dist.modalities.Cardinal.join(', ') || '없음'}]`,
      `- 고정궁(Fixed): ${dist.modalities.Fixed.length}개 [${dist.modalities.Fixed.join(', ') || '없음'}]`,
      `- 변통궁(Mutable): ${dist.modalities.Mutable.length}개 [${dist.modalities.Mutable.join(', ') || '없음'}]`,
      `- 앵글 원소·양식 보충: ${dist.ascElementMod} / ${dist.mcElementMod}`,
      `- 음양 극성 및 반구 분포: 남성/양(Fire+Air)=${dist.polarityYang} : 여성/음(Earth+Water)=${dist.polarityYin} | 지평선 상단(남반구 7~12H)=${dist.hemispheres.aboveHorizon} : 하단(북반구 1~6H)=${dist.hemispheres.belowHorizon} | 동반구(자율 10~3H)=${dist.hemispheres.eastern} : 서반구(관계 4~9H)=${dist.hemispheres.western}`,
      ``,
      `[앵글(Angles) 및 아랍 가상점(Lots)]`,
      `- ASC (상승점 / 1H Cusp): ${chart.angles.ASC.fullLabel} (황경 ${formatDMS(chart.houses.asc)}) | 차트 룰러: 고전 ${planetLabel(chart.houseDetails[0].lord)} / 현대 ${planetLabel(chart.houseDetails[0].modernRuler)} | 알무텐: ${chart.houseDetails[0].almuten.label}`,
      `- MC (중천점 / 10H Cusp): ${chart.angles.MC.fullLabel} (황경 ${formatDMS(chart.houses.mc)}) | 룰러: 고전 ${planetLabel(chart.houseDetails[9].lord)} / 현대 ${planetLabel(chart.houseDetails[9].modernRuler)} | 알무텐: ${chart.houseDetails[9].almuten.label}`,
      `- DSC (하강점 / 7H Cusp): ${chart.angles.DSC.fullLabel} (황경 ${formatDMS(chart.houses.dsc)})`,
      `- IC (천저점 / 4H Cusp): ${chart.angles.IC.fullLabel} (황경 ${formatDMS(chart.houses.ic)})`,
      `- Vertex (버텍스): ${chart.angles.Vertex.fullLabel} (${ formatDMS(chart.houses.vertex) })`,
      `- Part of Fortune (포르투나 ⊗): ${chart.partOfFortune.zodiac.fullLabel} (${chart.partOfFortune.houseInfo.label}) | 공식: ${chart.partOfFortune.formulaText} | 디스포지터: ${planetLabel(chart.partOfFortune.dispositor)} | 알무텐: ${chart.partOfFortune.almuten.label}`,
      `- Part of Spirit (스피릿): ${chart.partOfSpirit.zodiac.fullLabel} (${chart.partOfSpirit.houseInfo.label}) | 디스포지터: ${planetLabel(chart.partOfSpirit.dispositor)}`,
      ``,
      `[1H ~ 12H 하우스 커스프 전수 리스트 (${getHouseSystemName(houseSystem)})]`,
    ];

    for (const h of chart.houseDetails) {
      const rulerPair =
        h.lord === h.modernRuler
          ? `${planetLabel(h.lord)}`
          : `고전 ${planetLabel(h.lord)} / 현대 ${planetLabel(h.modernRuler)}`;
      lines.push(
        `- ${String(h.house).padStart(2, '0')}H 커스프: ${h.zodiac.fullLabel} (황경 ${formatDMS(h.longitude)}) | 지배성: ${rulerPair} | 알무텐: ${h.almuten.label}`
      );
    }

    lines.push(``);
    lines.push(`[10행성 + 키론 · 노드 · 릴리스 무손실 스펙 리스트]`);

    for (const id of [...TEN_PLANETS, ...EXTRA_POINTS]) {
      const b = chart.bodies[id];
      if (!b) continue;
      const latStr = `황위 ${formatDMS(b.latitude, true)}`;
      const rulersStr = formatDegreeRulersCompact(b.dignity.rulers, chart.isDiurnal);
      const dignityPart = b.dignity.isClassical
        ? `고전품위: ${b.dignity.summary}`
        : `현대행성/감응점`;

      lines.push(
        `- ${planetLabel(id)}: ${b.zodiac.fullLabel} (${b.houseInfo.label}, ${latStr}) | ${b.motionDir}, 일일속도 ${b.speedFormatted}, ${b.speedTempo} | 태양관계: ${b.solarCond.label} | ${dignityPart} | ${rulersStr}`
      );
    }

    lines.push(``);
    lines.push(`[메이저 애스펙트 전수 리스트 (0° · 60° · 90° · 120° · 180°) — 총 ${majorBodyAspects.length}개]`);
    if (majorBodyAspects.length === 0) {
      lines.push(`- 해당 오브 내 메이저 애스펙트 없음`);
    } else {
      for (const asp of majorBodyAspects) {
        lines.push(
          `- ${planetLabel(asp.bodyA.id)} ${asp.aspect.symbol} ${planetLabel(asp.bodyB.id)} [${asp.aspect.name}(${asp.aspect.ko} ${asp.aspect.angle}°)] | 오브 ${asp.orbFormatted} | ${asp.phaseKo}`
        );
      }
    }

    if (includeMinorAspects) {
      lines.push(``);
      lines.push(`[마이너 애스펙트 전수 리스트 (30° · 45° · 135° · 150°) — 총 ${minorBodyAspects.length}개]`);
      if (minorBodyAspects.length === 0) {
        lines.push(`- 해당 오브 내 마이너 애스펙트 없음`);
      } else {
        for (const asp of minorBodyAspects) {
          lines.push(
            `- ${planetLabel(asp.bodyA.id)} ${asp.aspect.symbol} ${planetLabel(asp.bodyB.id)} [${asp.aspect.name}(${asp.aspect.ko} ${asp.aspect.angle}°)] | 오브 ${asp.orbFormatted} | ${asp.phaseKo}`
          );
        }
      }
    } else {
      lines.push(``);
      lines.push(`- 마이너 애스펙트 (30°·45°·135°·150°): [옵션 비활성화 상태]`);
    }

    lines.push(``);
    lines.push(`[행성 ↔ 앵글(ASC·MC) 및 포르투나 주요 애스펙트 (오브 5° 이내)]`);
    if (angleAspects.length === 0) {
      lines.push(`- 5° 이내 앵글/포르투나 애스펙트 없음`);
    } else {
      for (const a of angleAspects) {
        lines.push(
          `- ${planetLabel(a.transit.id)} ${a.aspect.symbol} ${a.natal.label} [${a.aspect.name}(${a.aspect.ko} ${a.aspect.angle}°)] | 오브 ${a.orbFormatted} | ${a.phaseKo}`
        );
      }
    }

    lines.push(``);
    lines.push(`[고전 리셉션 · 안티스키아 · 주요 항성 회합 보충]`);
    lines.push(
      `- 상호 리셉션 (Mutual Receptions): ${receptions.mutuals.length > 0 ? receptions.mutuals.join(' ;; ') : '없음'}`
    );
    lines.push(
      `- 주요 일방 리셉션 (Unilateral Receptions): ${receptions.unilaterals.length > 0 ? receptions.unilaterals.join(' ;; ') : '없음'}`
    );
    const antisciaSummary = CLASSICAL_SEVEN.map(
      (id) => `${PLANET_META[id].ko}[Ant:${chart.bodies[id].antiscion.compactLabel}]`
    ).join(', ');
    lines.push(
      `- 7행성 안티스키아 및 회합(1°30' 이내): ${antisciaContacts.length > 0 ? antisciaContacts.join(' / ') : '회합 없음'} (참고 도수: ${antisciaSummary})`
    );
    lines.push(
      `- 주요 항성 회합 (1°30' 이내): ${fixedStarHits.length > 0 ? fixedStarHits.map((h) => h.text).join(' / ') : '없음'}`
    );

    return lines.join('\n');
  },
};
