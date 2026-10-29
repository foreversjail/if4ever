import { refreshHoraryNow } from '../core/state.js';
import {
  CLASSICAL_SEVEN,
  HOUSE_SYSTEMS,
  PLANET_META,
  analyzeAntisciaContacts,
  analyzeFixedStarConjunctions,
  analyzeMoonTrajectory,
  analyzeReceptions,
  angularSeparation,
  computeChartAspects,
  computeCrossAspects,
  computePlanetaryDayAndHour,
  computeWesternChart,
  formatDMS,
  formatOrbDM,
  formatSiderealHMS,
  getHouseSystemName,
  planetLabel,
} from './westAstroCore.js';

const OUTER_THREE = ['Uranus', 'Neptune', 'Pluto'];

function formatDegreeRulersInline(rulers, isDiurnal) {
  const dom = PLANET_META[rulers.domicileRuler]?.ko || rulers.domicileRuler;
  const exa = rulers.exaltationRuler
    ? `${PLANET_META[rulers.exaltationRuler].ko}(${rulers.exaltationExactDeg}°)`
    : '없음';
  const tDay = PLANET_META[rulers.triplicity.day].ko;
  const tNight = PLANET_META[rulers.triplicity.night].ko;
  const tPart = PLANET_META[rulers.triplicity.participating].ko;
  const activeTag = isDiurnal ? `주간주=${tDay}` : `야간주=${tNight}`;
  const term = `${PLANET_META[rulers.term.ruler].ko}(${rulers.term.startDeg}°~${rulers.term.endDeg}°)`;
  const face = `${PLANET_META[rulers.face.ruler].ko}(${rulers.face.startDeg}°~${rulers.face.endDeg}°)`;

  return `도수주인: 룰러(Domicile)=${dom}, 엑절(Exaltation)=${exa}, 삼궁(Triplicity)=[낮:${tDay}·밤:${tNight}·참여:${tPart} | 현섹트:${activeTag}], 텀(Term)=${term}, 페이스(Face)=${face}`;
}

function evaluateHoraryStrictures(chart) {
  const notes = [];
  const ascDeg = chart.angles.ASC.degInSign;
  if (ascDeg < 3.0) {
    notes.push(`초기 상승도수(Early ASC ${chart.angles.ASC.dmsInSign} < 3° — 질문 시기상조/상황 미성숙 가능성)`);
  } else if (ascDeg >= 27.0) {
    notes.push(`말기 상승도수(Late ASC ${chart.angles.ASC.dmsInSign} ≥ 27° — 사안 기결론/변화 여지 희박 가능성)`);
  }

  const moonLon = chart.bodies.Moon.longitude;
  // Via Combusta: 15° Libra (195°) ~ 15° Scorpio (225°)
  if (moonLon >= 195.0 && moonLon < 225.0) {
    // Exception near Spica (~24° Libra = 204°)
    const nearSpica = Math.abs(moonLon - 204.1) <= 1.5;
    notes.push(
      nearSpica
        ? `달 불탄 길(Via Combusta: 천칭 15°~전갈 15°) 위치하나 길성 항성 Spica 회합으로 흉의 중화`
        : `달 불탄 길(Via Combusta: 천칭 15°~전갈 15° 구간 내 ${chart.bodies.Moon.zodiac.fullLabel} — 정서적 불안정·돌발 변수 주의)`
    );
  }

  const saturnHouse = chart.bodies.Saturn.houseInfo.effectiveHouse;
  if (saturnHouse === 1) {
    notes.push(`토성 1하우스 위치(${chart.bodies.Saturn.isRetrograde ? '역행 가중' : '순행'} — 질문자 측 지연·억압 징표 점검)`);
  } else if (saturnHouse === 7) {
    notes.push(`토성 7하우스 위치(점성가 판단 오류 주의 또는 상대방/파트너 측 지연 징표)`);
  }

  if (chart.bodies.Moon.solarCond.code === 'Combust') {
    notes.push(`달 컴버스트(태양과 ${formatOrbDM(chart.bodies.Moon.solarCond.dist)} — 사건 가시성 약화·압도 주의)`);
  }

  return notes.length > 0 ? notes.join(' / ') : '특이 제약 없음 (표준 판독 적합)';
}

export const westHoraryEngine = {
  defaultOptions: {
    houseSystem: 'R',
    showOuterAux: true,
  },

  renderControls(container, options, updateOptions) {
    const houseSystem = options.houseSystem || 'R';
    const showOuterAux = options.showOuterAux !== false;

    const wrapper = document.createElement('div');
    wrapper.className = 'slot-panel';
    wrapper.innerHTML = `
      <div class="slot-header">
        <span class="slot-title">[서양 고전 호라리(Classical Horary) 설정 — 기본값: Regiomontanus · 고전 7행성 룰러십]</span>
        <button type="button" class="btn-mono" data-action="horary-now">
          [⏱️ 점사 시각 Now 즉시 갱신]
        </button>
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
          <input type="checkbox" data-field="showOuterAux" ${showOuterAux ? 'checked' : ''} />
          <span>외행성(천왕·해왕·명왕) 보조 좌표 및 밀접 접촉(3° 이내) 병기</span>
        </label>
      </div>
    `;

    wrapper.querySelector('[data-action="horary-now"]').addEventListener('click', () => {
      refreshHoraryNow();
    });

    wrapper.querySelector('[data-field="houseSystem"]').addEventListener('change', (e) => {
      updateOptions({ houseSystem: e.target.value });
    });

    wrapper.querySelector('[data-field="showOuterAux"]').addEventListener('change', (e) => {
      updateOptions({ showOuterAux: e.target.checked });
    });

    container.appendChild(wrapper);
  },

  async compute(ctx) {
    const s = ctx.horarySolar;
    const houseSystem = ctx.options?.houseSystem || 'R';
    const showOuterAux = ctx.options?.showOuterAux !== false;

    const chart = await computeWesternChart({
      utcDate: s.utcDate,
      latitude: ctx.geo.latitude,
      longitude: ctx.geo.longitude,
      utcOffset: ctx.geo.utcOffset,
      houseSystem,
    });

    const chartLordId = chart.houseDetails[0].lord;
    const planetaryHour = computePlanetaryDayAndHour(
      s.utcDate,
      ctx.geo.latitude,
      ctx.geo.longitude,
      ctx.geo.utcOffset,
      chartLordId
    );
    const moonTraj = analyzeMoonTrajectory(chart);
    const majorAspects = computeChartAspects(chart.bodies, CLASSICAL_SEVEN, {
      includeMinor: false,
      useMoietyMax: true,
    });
    const receptions = analyzeReceptions(chart);

    // Antiscia contacts (classical 7 + Angles + PoF)
    const antisciaContacts = [...analyzeAntisciaContacts(chart, 1.5)];
    for (const idA of CLASSICAL_SEVEN) {
      const bA = chart.bodies[idA];
      for (const extraPt of [
        { label: 'DSC(하강점)', lon: chart.houses.dsc },
        { label: 'IC(천저점)', lon: chart.houses.ic },
        { label: 'Part of Fortune(포르투나)', lon: chart.partOfFortune.longitude },
      ]) {
        const dAnt = angularSeparation(bA.antiscion.longitude, extraPt.lon);
        if (dAnt <= 1.5) {
          antisciaContacts.push(
            `${planetLabel(idA)} Antiscion[${bA.antiscion.compactLabel}] ☌ ${extraPt.label} (오브 ${formatOrbDM(dAnt)})`
          );
        }
        const dContra = angularSeparation(bA.contraAntiscion.longitude, extraPt.lon);
        if (dContra <= 1.5) {
          antisciaContacts.push(
            `${planetLabel(idA)} Contra-antiscion[${bA.contraAntiscion.compactLabel}] ☌ ${extraPt.label} (오브 ${formatOrbDM(dContra)})`
          );
        }
      }
    }

    // Fixed stars (include Nodes as well)
    const fixedStarHits = await analyzeFixedStarConjunctions(chart, 1.5);
    const questionStr = String(ctx.prompt?.question || '').trim() || '(미입력)';

    const lines = [
      `[15] 서양 고전 호라리 점성술 (卜占占星術 / Classical Horary Astrology)`,
      `- 질문: ${questionStr}`,
      `- 점사 시각 (UTC): ${s.utcDate.toISOString()} (JD ${chart.jdUt.toFixed(6)} UT / ΔT ${(s.astronomy.deltaTSeconds).toFixed(2)}s)`,
      `- 점사 시각 (현지 표준시): ${s.formatted.civil} (${s.formatted.utcOffsetLabel}, 관측지: ${ctx.geo.label})`,
      `- 위도 / 경도: ${ctx.geo.latitude.toFixed(4)}° (${ctx.geo.latitude >= 0 ? 'N' : 'S'}), ${ctx.geo.longitude.toFixed(4)}° (${ctx.geo.longitude >= 0 ? 'E' : 'W'})`,
      `- 항성시 (Sidereal Time): GAST ${formatSiderealHMS(chart.gastHours)} / LAST ${formatSiderealHMS(chart.lastHours)} (RAMC ${formatDMS(chart.ramcDeg)} | 진황도경사각 ε = ${formatDMS(chart.trueObliquity)})`,
      `- 황도 및 하우스 체계: Tropical Zodiac (회귀황도) / ${getHouseSystemName(houseSystem)} Houses / 고전 7행성 룰러십 (천문엔진: ${chart.sweActive ? 'Swiss Ephemeris WASM' : 'Astronomy Engine DE405'})`,
      `- 차트 섹트 (Sect): ${chart.sectLabel}`,
      `- 고전 판독 전 점검사항 (Considerations): ${evaluateHoraryStrictures(chart)}`,
      ``,
      `[행성일(Planetary Day) 및 행성시(Planetary Hour) · 근본성(Radicality)]`,
      `- 당일 지방 일출 / 일몰: 일출 ${planetaryHour.sunriseLocal} / 일몰 ${planetaryHour.sunsetLocal}`,
      `- 행성일 (Planetary Day): ${planetaryHour.dayWeekdayLabel} — 일주성(Day Ruler): ${planetLabel(planetaryHour.dayRuler)}`,
      `- 행성시 (Planetary Hour): ${planetaryHour.isDayHour ? '주간(Day)' : '야간(Night)'} 제${planetaryHour.hourIndex1Based}행성시 (일출 후 통산 ${planetaryHour.globalHour1To24}/24시, 구간 ${planetaryHour.hourWindowLocal}${planetaryHour.hourLengthMinutes ? `, 1행성시=${planetaryHour.hourLengthMinutes}분` : ''}) — 시주성(Hour Ruler): ${planetLabel(planetaryHour.hourRuler)}`,
      `- 차트 룰러(1H 로드) 일치 여부 (Radicality): 1H 로드 ${planetLabel(chartLordId)} vs 행성시 로드 ${planetLabel(planetaryHour.hourRuler)} → ${planetaryHour.radicality}`,
      ``,
      `[앵글(Angles) · 아랍 가상점(Lots) · 달의 교점(Lunar Nodes)]`,
      `- ASC (상승점 / 1H Cusp): ${chart.angles.ASC.fullLabel} (황경 ${formatDMS(chart.houses.asc)}) | 고전 로드: ${planetLabel(chart.houseDetails[0].lord)} | 알무텐: ${chart.houseDetails[0].almuten.label}`,
      `- MC (중천점 / 10H Cusp): ${chart.angles.MC.fullLabel} (황경 ${formatDMS(chart.houses.mc)}) | 고전 로드: ${planetLabel(chart.houseDetails[9].lord)} | 알무텐: ${chart.houseDetails[9].almuten.label}`,
      `- DSC (하강점 / 7H Cusp): ${chart.angles.DSC.fullLabel} (황경 ${formatDMS(chart.houses.dsc)}) | 고전 로드: ${planetLabel(chart.houseDetails[6].lord)} | 알무텐: ${chart.houseDetails[6].almuten.label}`,
      `- IC (천저점 / 4H Cusp): ${chart.angles.IC.fullLabel} (황경 ${formatDMS(chart.houses.ic)}) | 고전 로드: ${planetLabel(chart.houseDetails[3].lord)} | 알무텐: ${chart.houseDetails[3].almuten.label}`,
      `- Part of Fortune (포르투나 ⊗): ${chart.partOfFortune.zodiac.fullLabel} (황경 ${formatDMS(chart.partOfFortune.longitude)}) | 소속: ${chart.partOfFortune.houseInfo.label} | 산출식: ${chart.partOfFortune.formulaText} | 디스포지터(Dispositor): ${planetLabel(chart.partOfFortune.dispositor)} [${chart.partOfFortune.dispositorBody.zodiac.compactLabel}, ${chart.partOfFortune.dispositorBody.houseInfo.label}, 품위 ${chart.partOfFortune.dispositorBody.dignity.score >= 0 ? '+' : ''}${chart.partOfFortune.dispositorBody.dignity.score}점] | 알무텐: ${chart.partOfFortune.almuten.label}`,
      `- Part of Spirit (스피릿): ${chart.partOfSpirit.zodiac.fullLabel} (황경 ${formatDMS(chart.partOfSpirit.longitude)}) | 소속: ${chart.partOfSpirit.houseInfo.label} | 디스포지터: ${planetLabel(chart.partOfSpirit.dispositor)}`,
      `- North Node (진북교점 ☊ / Caput Draconis): ${chart.bodies.TrueNode.zodiac.fullLabel} (${chart.bodies.TrueNode.houseInfo.label}) | 일일속도 ${chart.bodies.TrueNode.speedFormatted} [평균북교점 Mean Node: ${chart.bodies.MeanNode.zodiac.fullLabel}]`,
      `- South Node (진남교점 ☋ / Cauda Draconis): ${chart.bodies.SouthNode.zodiac.fullLabel} (${chart.bodies.SouthNode.houseInfo.label}) | 일일속도 ${chart.bodies.SouthNode.speedFormatted}`,
      ``,
      `[1H ~ 12H 하우스 커스프 전수 리스트 (${getHouseSystemName(houseSystem)})]`,
    ];

    for (const h of chart.houseDetails) {
      const lordBody = chart.bodies[h.lord];
      lines.push(
        `- ${String(h.house).padStart(2, '0')}H 커스프: ${h.zodiac.fullLabel} (황경 ${formatDMS(h.longitude)}) | 고전 지배성(Lord): ${planetLabel(h.lord)} [현재 ${lordBody.zodiac.compactLabel}, ${lordBody.houseInfo.label}] | 커스프 알무텐(Almuten): ${h.almuten.label}`
      );
    }

    lines.push(``);
    lines.push(`[전 행성 무손실 스펙 리스트 — 고전 7행성${showOuterAux ? ' + 외행성 보조' : ''}]`);

    const planetList = showOuterAux ? [...CLASSICAL_SEVEN, ...OUTER_THREE] : [...CLASSICAL_SEVEN];
    for (const pId of planetList) {
      const b = chart.bodies[pId];
      if (!b) continue;
      const rulersStr = formatDegreeRulersInline(b.dignity.rulers, chart.isDiurnal);
      const latStr = `황위 ${formatDMS(b.latitude, true)}`;
      const dignityText = b.dignity.isClassical
        ? `필수품위: ${b.dignity.summary}`
        : `보조외행성(고전 5품위 비적용 — 고정 항성급 변수로만 참조)`;

      lines.push(
        `- ${planetLabel(pId)}: ${b.zodiac.fullLabel} (${b.houseInfo.label}, ${latStr}) | ${b.motionDir}, 일일속도 ${b.speedFormatted}, ${b.speedTempo} | 태양관계: ${b.solarCond.label} | ${dignityText} | ${rulersStr}`
      );
    }

    lines.push(``);
    lines.push(`[달(Moon)의 정밀 궤적 및 Void of Course 판독]`);
    lines.push(
      `- 달의 위상 및 속도: ${moonTraj.phaseName} (태양-달 이각 ${formatDMS(moonTraj.elongation)}, 조도 ${moonTraj.illuminationPct.toFixed(1)}%) | 속도 ${chart.bodies.Moon.speedFormatted} (${chart.bodies.Moon.speedTempo})`
    );
    lines.push(
      `- 현재 별자리 잔여 도수: ${chart.bodies.Moon.zodiac.sign.en}(${chart.bodies.Moon.zodiac.sign.ko}) 탈출까지 ${moonTraj.degToSignExitStr} 남음 (약 ${moonTraj.hoursToSignExit.toFixed(2)}시간 후 다음 별자리 진입)`
    );
    lines.push(`- Void of Course 여부: ${moonTraj.vocSummary}`);

    if (moonTraj.lastSeparation) {
      const ls = moonTraj.lastSeparation;
      lines.push(
        `- 직전 분리각 (Last Separation): Moon ${ls.aspectName} ${ls.planetLabel} — 분리 경과 도수 ${ls.arcElapsedStr} (약 ${ls.dtHoursAgo.toFixed(2)}시간 전, ${ls.inCurrentSign ? '현재 별자리 내 형성 후 분리' : '직전 별자리에서 형성 후 분리'})`
      );
    } else {
      lines.push(`- 직전 분리각 (Last Separation): 최근 35° 이내 메이저 분리각 없음`);
    }

    if (moonTraj.upcomingInSign.length > 0) {
      lines.push(
        `- 향후 별자리 탈출 전 맺는 모든 메이저 접근각 (시간순 총 ${moonTraj.upcomingInSign.length}개):`
      );
      moonTraj.upcomingInSign.forEach((app, idx) => {
        lines.push(
          `  ${idx + 1}) Moon → ${app.aspectName} ${app.planetLabel} | 정확한 완성까지 남은 각도차 ${app.arcRemainingStr} (약 ${app.dtHours.toFixed(2)}시간 후, 완성 시 달 위치 ${app.moonExactZodiac})`
        );
      });
    } else {
      lines.push(
        `- 향후 별자리 탈출 전 맺는 메이저 접근각: 없음 (현 별자리 내 7행성과 완성되는 메이저 접근각 0개)`
      );
    }

    lines.push(``);
    lines.push(`[고전 7행성 간 메이저 애스펙트 매트릭스 (Applying/Separating · Moiety 판정)]`);
    if (majorAspects.length === 0) {
      lines.push(`- 유효 오브 내 고전 7행성 간 메이저 애스펙트 없음`);
    } else {
      for (const asp of majorAspects) {
        const moietyTag = asp.withinMoiety
          ? `Moiety 충족 [한계 ${asp.moietyLimit.toFixed(2)}° 이내 — 실전 유효]`
          : `Moiety 초과 [한계 ${asp.moietyLimit.toFixed(2)}° 밖 — 플라틱/약함]`;
        lines.push(
          `- ${planetLabel(asp.bodyA.id)} ${asp.aspect.symbol} ${planetLabel(asp.bodyB.id)} [${asp.aspect.name}(${asp.aspect.ko} ${asp.aspect.angle}°)] | 오브 ${asp.orbFormatted} | ${asp.phaseKo} | ${moietyTag}`
        );
      }
    }

    // Auxiliary close aspects with Angles / PoF / Outer Planets (within 3°)
    const auxTargets = [
      { id: 'ASC', label: 'ASC(상승점)', longitude: chart.houses.asc },
      { id: 'MC', label: 'MC(중천점)', longitude: chart.houses.mc },
      { id: 'PoF', label: 'Part of Fortune(포르투나)', longitude: chart.partOfFortune.longitude },
      ...(showOuterAux
        ? OUTER_THREE.map((id) => ({
            id,
            label: planetLabel(id),
            longitude: chart.bodies[id].longitude,
          }))
        : []),
    ];
    const auxHits = computeCrossAspects(
      CLASSICAL_SEVEN.map((id) => chart.bodies[id]),
      auxTargets,
      { maxOrbDeg: 3.0, includeMinor: false }
    );
    if (auxHits.length > 0) {
      lines.push(`- 앵글/포르투나${showOuterAux ? '/외행성' : ''} 근접 메이저 각 (3°00' 이내 보조):`);
      for (const h of auxHits) {
        lines.push(
          `  · ${planetLabel(h.transit.id)} ${h.aspect.symbol} ${h.natal.label} [${h.aspect.name} ${h.aspect.angle}°] | 오브 ${h.orbFormatted} | ${h.phaseKo}`
        );
      }
    }

    lines.push(``);
    lines.push(`[리셉션(Receptions) 및 안티스키아(Antiscia / Contra-antiscia)]`);
    lines.push(
      `- 상호 리셉션 (Mutual Receptions): ${receptions.mutuals.length > 0 ? receptions.mutuals.join(' ;; ') : '없음'}`
    );
    lines.push(
      `- 주요 일방 리셉션 (Unilateral Major Receptions): ${receptions.unilaterals.length > 0 ? receptions.unilaterals.join(' ;; ') : '없음'}`
    );

    const antisciaTable = CLASSICAL_SEVEN.map((id) => {
      const b = chart.bodies[id];
      return `${PLANET_META[id].ko}: Antiscion ${b.antiscion.compactLabel} / Contra ${b.contraAntiscion.compactLabel}`;
    }).join(' | ');
    lines.push(`- 7행성 안티스키아/콘트라안티스키아 도수: ${antisciaTable}`);
    lines.push(
      `- 안티스키아 회합 접촉 (1°30' 이내): ${antisciaContacts.length > 0 ? antisciaContacts.join(' / ') : '없음'}`
    );

    lines.push(``);
    lines.push(`[주요 항성(Fixed Stars) 회합 — 오브 1°30' 이내]`);
    if (fixedStarHits.length === 0) {
      lines.push(`- 회합 항성: 없음 (18대 주요 고전 항성과 1°30' 이내 회합하는 행성/앵글/포르투나 없음)`);
    } else {
      for (const hit of fixedStarHits) {
        lines.push(`- 항성 회합: ${hit.text}`);
      }
    }

    return lines.join('\n');
  },
};
