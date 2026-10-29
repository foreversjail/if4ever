import { refreshHoraryNow } from '../core/state.js';
import {
  NINE_GRAHAS,
  RASHIS,
  computeTajikaAspects,
  computeTaraAndChandraBala,
  computeVedicChart,
  grahaLabel,
} from './vedicAstroCore.js';

function buildVedicEngineVariant({ no, titleKo, isPrashna }) {
  return {
    defaultOptions: {
      nodeMode: 'true', // 'true' | 'mean'
    },

    renderControls(container, options, updateOptions) {
      const nodeMode = options.nodeMode || 'true';
      const wrapper = document.createElement('div');
      wrapper.className = 'slot-panel';
      wrapper.innerHTML = `
        <div class="slot-header">
          <span class="slot-title">[인도 베딕 점성술(Jyotish) — Lahiri 항성황도 · Whole Sign · D1/D9 · Vimshottari 설정]</span>
          ${
            isPrashna
              ? '<button type="button" class="btn-mono" data-action="vedic-now">[⏱️ 프라슈나 점사 시각 Now 즉시 갱신]</button>'
              : ''
          }
        </div>
        <div class="slot-row" style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
          <span class="field-tag">라후·케투(Rahu/Ketu) 교점 기준:</span>
          <div class="segmented-group">
            <button type="button" class="segmented-btn ${nodeMode === 'true' ? 'is-active' : ''}" data-node="true">
              True Node (진교점 — 기본 정밀)
            </button>
            <button type="button" class="segmented-btn ${nodeMode === 'mean' ? 'is-active' : ''}" data-node="mean">
              Mean Node (평균교점 — 고전 파라샤라 병용)
            </button>
          </div>
          <span class="field-tag" style="opacity:0.8;">세차 기준: Lahiri (Chitrapaksha) 고정 | 하우스: Whole Sign</span>
        </div>
      `;

      if (isPrashna) {
        wrapper.querySelector('[data-action="vedic-now"]').addEventListener('click', () => {
          refreshHoraryNow();
        });
      }

      wrapper.querySelectorAll('[data-node]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateOptions({ nodeMode: btn.getAttribute('data-node') });
        });
      });

      container.appendChild(wrapper);
    },

    async compute(ctx) {
      const useTrueNode = (ctx.options?.nodeMode || 'true') === 'true';
      const primarySolar = isPrashna ? ctx.horarySolar : ctx.natalSolar;
      const dashaRefUtc = ctx.horarySolar.utcDate; // Active Dasha evaluated at current/query date!

      const vc = await computeVedicChart({
        utcDate: primarySolar.utcDate,
        latitude: ctx.geo.latitude,
        longitude: ctx.geo.longitude,
        utcOffset: ctx.geo.utcOffset,
        targetDashaUtcDate: dashaRefUtc,
        useTrueNode,
      });

      const questionStr = String(ctx.prompt?.question || '').trim() || '(미입력)';
      const { lagna, specialLagnas, panchanga, grahas, drishti, yogaAnalysis, vimshottari } = vc;

      const lines = [
        `[${no}] ${titleKo} (Jyotish — Lahiri Chitrapaksha Sidereal · Whole Sign · D1/D9/Vimshottari)`,
        `- 질문/주제: ${questionStr}`,
        `- 기준 구분 및 성별: ${isPrashna ? '프라슈나(Prashna · 점사 시각 기준)' : '잔마 쿤달리(Janma Kundali · 출생 네이탈 기준)'} | ${ctx.genderLabel}`,
        `- 기준 시각 및 관측지: 표준시 ${primarySolar.formatted.civil} (UTC ${primarySolar.utcDate.toISOString().replace('T', ' ').slice(0, 19)}) | 관측지: ${ctx.geo.label}`,
        `- 적용 세차 보정 (Lahiri Ayanamsa): ${vc.ayanamsaDMS} (${vc.ayanamsa.toFixed(6)}°) | 하우스 체계: Whole Sign (Lagna Rashi = 1H) | 교점: ${vc.nodeModeLabel} | 천문 엔진: ${vc.sweActive ? 'Swiss Ephemeris WASM' : 'VSOP87/ELP2000 Analytical'}`,
        ``,
        `[판창가 (Panchanga — 5대 시간 요소)]`,
        `- 1. Vara (요일) & Hora (행성시): ${panchanga.vara} | 현재 호라: ${panchanga.hora}`,
        `- 2. Tithi (음력 위상일): ${panchanga.tithi.label}`,
        `- 3. Nakshatra (달의 항성숙): #${panchanga.nakshatra.no} ${panchanga.nakshatra.skt}(${panchanga.nakshatra.ko}) — Pada ${panchanga.nakshatra.pada} (지배성: ${grahaLabel(panchanga.nakshatra.lord)} | 신격: ${panchanga.nakshatra.deity} · Gana: ${panchanga.nakshatra.gana} | 경과 ${panchanga.nakshatra.elapsedPct}% · 잔여 ${panchanga.nakshatra.remainingPct}%)`,
        `- 4. Yoga (니티야 요가): ${panchanga.yoga.label}`,
        `- 5. Karana (카라나): ${panchanga.karana.label}`,
        ``,
        `[특수 라그나 (Special Lagnas & Upagraha)]`,
        `- Udaya Lagna (ASC · 상승점): ${lagna.d1.fullLabel} (1H · 로드: ${grahaLabel(lagna.d1.rashi.lord)}) | Nakshatra: ${lagna.nakshatra.skt} Pada ${lagna.nakshatra.pada} (Lord: ${lagna.nakshatra.lord}) | Midheaven(MC): ${lagna.mc.fullLabel}`,
        `- Arudha Lagna (AL · 아루다 파다): ${specialLagnas.arudhaLagna.rashi.skt}/${specialLagnas.arudhaLagna.rashi.en}(${specialLagnas.arudhaLagna.rashi.ko}) — Lagna 대비 ${specialLagnas.arudhaLagna.houseFromLagna}H (${specialLagnas.arudhaLagna.exceptionNote})`,
        `- Chandra Lagna (달 기준 1H): ${specialLagnas.chandraLagna.skt}/${specialLagnas.chandraLagna.en}(${specialLagnas.chandraLagna.ko}) | Surya Lagna (태양 기준 1H): ${specialLagnas.suryaLagna.skt}/${specialLagnas.suryaLagna.en}(${specialLagnas.suryaLagna.ko})`,
        `- Gulika / Mandi (굴리카 · 토성 업장점): ${specialLagnas.gulika.rashiInfo.fullLabel} (${specialLagnas.gulika.houseFromLagna}H | Nakshatra: ${specialLagnas.gulika.nakshatra.skt} Pada ${specialLagnas.gulika.nakshatra.pada} | ${specialLagnas.gulika.partNote})`,
        ``,
        `[라시 차트 (Rashi Chart, D1) — Lagna 및 9 Grahas 전수 상세]`,
        `- Lagna (Udaya ASC): ${lagna.d1.fullLabel} (1H · Rashi Lord: ${lagna.d1.rashi.lord}) | ${lagna.nakshatra.skt}(${lagna.nakshatra.ko}) - Pada ${lagna.nakshatra.pada} (Lord: ${lagna.nakshatra.lord})`,
      ];

      for (const id of NINE_GRAHAS) {
        const g = grahas[id];
        const karakaStr = g.karaka
          ? `${g.karaka.code}[${g.karaka.skt} · ${g.karaka.ko}]`
          : '교점(7카라카 외)';
        const ownedH = yogaAnalysis.housesOwnedBy[id]
          ? ` (지배하우스: ${yogaAnalysis.housesOwnedBy[id].map((h) => `${h}H`).join('·')})`
          : '';

        lines.push(
          `- ${grahaLabel(id)}${ownedH}: ${g.d1.fullLabel} (${g.d1House}H) | ${g.nakshatra.skt}(${g.nakshatra.ko}) - Pada ${g.nakshatra.pada} (Lord: ${g.nakshatra.lord}) | ${g.motionDir}, ${g.astaLabel} | 품위: ${g.d1Dignity.label}, ${g.digbalaLabel} | 자이미니: ${karakaStr}`
        );
      }

      // 1H ~ 12H Whole Sign Bhava Lords Summary
      const bhavaSummary = [];
      for (let h = 1; h <= 12; h += 1) {
        const rIdx = (lagna.d1.rashiIndex + h - 1) % 12;
        const r = RASHIS[rIdx];
        bhavaSummary.push(`${h}H:${r.skt}(${r.lord}→${grahas[r.lord].d1House}H)`);
      }
      lines.push(`- 1H~12H 홀사인 바바(Bhava) 로드 배치 요약: ${bhavaSummary.join(' | ')}`);

      // Navamsha Chart (D9)
      const lagnaVargottama = lagna.d9.isVargottama ? '[Vargottama(바르고타마)]' : '일반';
      const lagnaPushkara = lagna.d9.isPushkara ? '[Pushkara Navamsha]' : '-';
      lines.push(
        ``,
        `[나밤샤 차트 (Navamsha Chart, D9) — 9분할 심층 역량·결실·배우자 차트 전수 배치]`,
        `- D9 Lagna: ${lagna.d9.d9Rashi.skt}/${lagna.d9.d9Rashi.en}(${lagna.d9.d9Rashi.ko}${lagna.d9.d9Rashi.symbol}) (D9 1H / Lord: ${lagna.d9.d9Rashi.lord} / ${lagnaVargottama} / Pushkara: ${lagnaPushkara})`
      );

      for (const id of NINE_GRAHAS) {
        const g = grahas[id];
        const vTag = g.d9.isVargottama ? '[Vargottama(바르고타마 — D1=D9 극강)]' : '비바르고타마';
        const pTag = g.d9.isPushkara ? '[Pushkara Navamsha(푸슈카라 길조 도수)]' : '일반 도수';
        lines.push(
          `- D9 ${grahaLabel(id)}: ${g.d9.d9Rashi.skt}/${g.d9.d9Rashi.en}(${g.d9.d9Rashi.ko}${g.d9.d9Rashi.symbol}) (D9 ${g.d9House}H / D9 품위: ${g.d9Dignity.label} / ${vTag} / ${pTag})`
        );
      }

      // Graha Drishti (베딕 특수 시선)
      lines.push(
        ``,
        `[베딕 특수 시선 (Graha Drishti — 기본 7번째 + 화성 4·8 / 목성 5·9 / 토성 3·10 / 라후·케투 5·9)]`
      );
      for (const item of drishti.drishtiList) {
        const segs = item.targets.map((t) => {
          const sp = t.isSpecial ? `${t.nthSign}번째[특수시선]` : `7번째[정면시선]`;
          const occStr = t.occupants.length > 0 ? `피시선: ${t.occupants.join(', ')}` : '공궁';
          return `${sp} → ${t.house}H ${t.rashi.skt}(${occStr})`;
        });
        lines.push(`- ${grahaLabel(item.grahaId)} 시선 투사: ${segs.join(' | ')}`);
      }

      // Yogas & Parivartanas
      lines.push(``, `[주요 요가(Yogas) 및 파리바르타나(Parivartana · 하우스 로드 상호교환) 탐지 내역]`);
      if (yogaAnalysis.parivartanas.length > 0) {
        for (const pv of yogaAnalysis.parivartanas) {
          lines.push(`- [상호교환] ${pv}`);
        }
      } else {
        lines.push(`- [상호교환] 성립된 Rashi Parivartana(별자리 로드 맞교환) 없음`);
      }

      if (yogaAnalysis.yogas.length > 0) {
        for (const yg of yogaAnalysis.yogas) {
          lines.push(`- [요가 성립] ${yg}`);
        }
      } else {
        lines.push(`- [요가 성립] 주요 고전 정형 요가 중첩 없음 (개별 하우스 로드·다샤 위주 판독)`);
      }

      // Prashna-Specific Section (Tara Bala / Chandra Bala / Tajika Aspects)
      if (isPrashna) {
        // Compute Natal Moon comparison too so practitioner gets both Lagna-based & Birth-Janma-based Tara/Chandra Bala!
        const natalVc = await computeVedicChart({
          utcDate: ctx.natalSolar.utcDate,
          latitude: ctx.geo.latitude,
          longitude: ctx.geo.longitude,
          utcOffset: ctx.geo.utcOffset,
          targetDashaUtcDate: dashaRefUtc,
          useTrueNode,
        });

        const lagnaTara = computeTaraAndChandraBala(
          lagna.nakshatra.index,
          lagna.d1.rashiIndex,
          grahas.Moon.nakshatra,
          grahas.Moon.d1.rashiIndex,
          `프라슈나 Lagna(${lagna.nakshatra.skt})`
        );

        const natalMoonTara = computeTaraAndChandraBala(
          natalVc.grahas.Moon.nakshatra.index,
          natalVc.grahas.Moon.d1.rashiIndex,
          grahas.Moon.nakshatra,
          grahas.Moon.d1.rashiIndex,
          `출생 Janma Moon(${natalVc.grahas.Moon.nakshatra.skt} · ${natalVc.grahas.Moon.d1.rashi.skt})`
        );

        const tajikaAspects = computeTajikaAspects(grahas);

        lines.push(
          ``,
          `[프라슈나(Prashna) 전용 심층 지표 — Tara Bala · Chandra Bala · Tajika 접근각]`,
          `- 프라슈나 Lagna 대비 달 Tara Bala: ${lagnaTara.taraLabel}`,
          `- 출생 본명숙(Janma Nakshatra) 대비 프라슈나 달 Tara Bala: ${natalMoonTara.taraLabel}`,
          `- 출생 달(Janma Rashi) 대비 프라슈나 Chandra Bala: ${natalMoonTara.chandraLabel}`
        );

        if (tajikaAspects.length > 0) {
          for (const tj of tajikaAspects) {
            lines.push(
              `- [Tajika Aspect] ${grahaLabel(tj.faster.id)}(빠름 · ${tj.faster.d1House}H) → ${grahaLabel(tj.slower.id)}(느림 · ${tj.slower.d1House}H): ${tj.asp.name} | 오브 ${tj.orbFormatted} (Deeptamsha 허용치 ${tj.deeptamshaLimit}°) | [${tj.tajikaType}]`
            );
          }
        } else {
          lines.push(`- [Tajika Aspect] 유효 Deeptamsha 오브 내 성립된 7행성 간 타지카 각도 없음`);
        }
      }

      // Vimshottari Dasha (120-Year Full Timeline + Active Maha -> All Antardashas -> All Pratyantardashas)
      const refDateIso = dashaRefUtc.toISOString().slice(0, 10);
      lines.push(
        ``,
        `[빔쇼타리 다샤 (Vimshottari Dasha — 120년 대운 및 ${refDateIso} 기준 현행 3단계 상세)]`,
        `- 시작 시점 달 나크샤트라 잔여 대운: ${grahaLabel(grahas.Moon.nakshatra.lord)} 잔여 ${vimshottari.firstBalanceYears}년 (달 진행률 ${grahas.Moon.nakshatra.elapsedPct}% 반영)`,
        `- 현행 3단계 활성 다샤 (${refDateIso} 기준): [${vimshottari.activeMaha.lord} Mahadasha (${vimshottari.activeMaha.startStr} ~ ${vimshottari.activeMaha.endStr}) → ${vimshottari.activeAntar.lord} Antardasha (${vimshottari.activeAntar.startStr} ~ ${vimshottari.activeAntar.endStr}) → ${vimshottari.activePratyantar.lord} Pratyantardasha (${vimshottari.activePratyantar.startStr} ~ ${vimshottari.activePratyantar.endStr})]`,
        `- 전체 120년 9대 마하다샤(Mahadasha) 타임라인:`
      );

      for (const m of vimshottari.mahadashas) {
        const mark = m === vimshottari.activeMaha ? ' ◀ [현재 진행 Mahadasha]' : '';
        lines.push(`  * ${grahaLabel(m.lord)} (${m.years}년): ${m.startStr} ~ ${m.endStr}${mark}`);
      }

      lines.push(
        `- 현행 [${vimshottari.activeMaha.lord} Mahadasha] 내부 전체 9개 안타르다샤(Antardasha · 소운) 전수 일람:`
      );
      for (const a of vimshottari.antardashas) {
        const mark = a === vimshottari.activeAntar ? ' ◀ [현재 진행 Antardasha]' : '';
        const preBirthNote = !a.inChartLife ? ' (기점 이전 경과분)' : '';
        lines.push(
          `  * ${a.mahaLord}-${a.lord}: ${a.startStr} ~ ${a.endStr}${preBirthNote}${mark}`
        );
      }

      lines.push(
        `- 현행 [${vimshottari.activeMaha.lord}-${vimshottari.activeAntar.lord} Antardasha] 내부 전체 9개 프라티안타르다샤(Pratyantardasha · 세운) 전수 일람:`
      );
      for (const p of vimshottari.pratyantardashas) {
        const mark = p === vimshottari.activePratyantar ? ' ◀ [현재 진행 Pratyantardasha]' : '';
        lines.push(
          `  * ${p.mahaLord}-${p.antarLord}-${p.lord}: ${p.startStr} ~ ${p.endStr}${mark}`
        );
      }

      return lines.join('\n');
    },
  };
}

export const vedicNatalEngine = buildVedicEngineVariant({
  no: '16',
  titleKo: '인도 베딕 네이탈',
  isPrashna: false,
});

export const vedicPrashnaEngine = buildVedicEngineVariant({
  no: '17',
  titleKo: '인도 베딕 프라슈나',
  isPrashna: true,
});
