import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
import JavaScriptObfuscator from 'javascript-obfuscator';
import { minify as terserMinify } from 'terser';
import { defineConfig } from 'vite';

const SITE_ORIGIN = 'https://if4ever.ywsz.work';

const SEO_ROUTES = [
  // NATAL (01 ~ 10)
  {
    id: 'saju',
    no: 'NATAL-01',
    category: 'NATAL',
    nameKo: '사주팔자',
    nameEn: 'Four Pillars of Destiny',
    desc: '진태양시·절입 정밀 보정 기반 사주 원국, 지장간, 십성, 12운성, 신살, 대운·세운 무손실 명리 연산.',
  },
  {
    id: 'ziwei',
    no: 'NATAL-02',
    category: 'NATAL',
    nameKo: '자미두수',
    nameEn: 'Zi Wei Dou Shu',
    desc: '자미두수 12궁 명반, 14주성·보좌살잡성·밝기, 사화(생년·대한·유년·자화), 대한·유년·소운 통합 포국.',
  },
  {
    id: 'qimen-natal',
    no: 'NATAL-03',
    category: 'NATAL',
    nameKo: '기문둔갑 평생국',
    nameEn: 'Qi Men Dun Jia Natal',
    desc: '홍국·연국 통합 기문둔갑 평생국 9궁 포국, 삼기육의·구궁·팔문·구성·팔신 및 평생 대운 분석.',
  },
  {
    id: 'liuren-natal',
    no: 'NATAL-04',
    category: 'NATAL',
    nameKo: '대육임 신수',
    nameEn: 'Da Liu Ren Natal',
    desc: '출생 시공간 기준 대육임 천지반 12궁, 사과(四課)·삼전(三傳), 천장 12신, 본명·행년 신수 원국 연산.',
  },
  {
    id: 'heluo',
    no: 'NATAL-05',
    category: 'NATAL',
    nameKo: '하락이수',
    nameEn: 'He Luo Li Shu',
    desc: '선천수·후천수 체용 도출, 원당효 및 대운(양효 9년·음효 6년)·세운 주역 64괘 명리 포국.',
  },
  {
    id: 'sukuyo',
    no: 'NATAL-06',
    category: 'NATAL',
    nameKo: '숙요점성술',
    nameEn: 'Sukuyo Astrology',
    desc: '밀교 불전 숙요경 기반 27숙 본명숙 산출, 명·업·태 삼원 및 안괴·성성·우쇠·친영위 6관계 매트릭스.',
  },
  {
    id: 'kyusei',
    no: 'NATAL-07',
    category: 'NATAL',
    nameKo: '구성기학',
    nameEn: 'Nine Star Ki',
    desc: '본명성·월명성·일명성·경사궁 도출 및 연반·월반·일반 후천정위 방위반과 오대흉살 정밀 검증.',
  },
  {
    id: 'west-natal',
    no: 'NATAL-08',
    category: 'NATAL',
    nameKo: '서양 네이탈 점성술',
    nameEn: 'Western Natal Astrology',
    desc: 'Swiss Ephemeris 정밀 천체력 기반 트로피컬 황도 10행성·노드·소행성, 플라시두스/홀사인 하우스 및 메이저·마이너 애스펙트.',
  },
  {
    id: 'west-transit',
    no: 'NATAL-09',
    category: 'NATAL',
    nameKo: '서양 트랜짓 점성술',
    nameEn: 'Western Transit & Progressions',
    desc: '네이탈 대비 실시간 트랜짓, 세컨더리 프로그레션, 솔라 아크 디렉션 및 솔라 리턴 통합 예측 차트.',
  },
  {
    id: 'vedic-natal',
    no: 'NATAL-10',
    category: 'NATAL',
    nameKo: '인도 베딕 네이탈',
    nameEn: 'Vedic Jyotish Natal',
    desc: '라히리 아야남사 항성황도 라시(D1)·나밤샤(D9)·다샴샤(D10), 27 낙샤트라 파다, 빔쇼타리 다샤 및 아쉬타카바르가.',
  },
  // HORARY (01 ~ 05)
  {
    id: 'qimen-horary',
    no: 'HORARY-01',
    category: 'HORARY',
    nameKo: '기문둔갑 시점국',
    nameEn: 'Qi Men Dun Jia Horary',
    desc: '점사 시각 기준 초신접기·보국법 기문둔갑 시점국 포국, 직부·직사·팔문·구성·팔신 및 격국 성패 판별.',
  },
  {
    id: 'liuren-horary',
    no: 'HORARY-02',
    category: 'HORARY',
    nameKo: '대육임 점사국',
    nameEn: 'Da Liu Ren Horary',
    desc: '점사 순간 월장가시 천지반, 사과삼전 9대종문 발용법(적극·비교·섭해·요극·묘성·별책·팔전·복음·반음) 정밀 기과.',
  },
  {
    id: 'taiyi',
    no: 'HORARY-03',
    category: 'HORARY',
    nameKo: '태을신수',
    nameEn: 'Tai Yi Shen Shu',
    desc: '태을신수 16궁 포국, 태을·문창·계신·합신·시격 및 주산·객산·정산 산출을 통한 시운·성패 감식.',
  },
  {
    id: 'west-horary',
    no: 'HORARY-04',
    category: 'HORARY',
    nameKo: '서양 고전 호라리',
    nameEn: 'Classical Western Horary',
    desc: '레지오몬타누스 하우스, 본원적·우발적 디그니티 점수표, 리셉션, 문 공전(Void of Course), 행성시 및 아랍 파츠.',
  },
  {
    id: 'vedic-prashna',
    no: 'HORARY-05',
    category: 'HORARY',
    nameKo: '인도 베딕 프라슈나',
    nameEn: 'Vedic Prashna Shastra',
    desc: '질문 순간의 아루다·프라슈나 라그나, 타자카 요가(이타살라·이슈라파·낙타·야마야), 판창가 5요소 정밀 판독.',
  },
  // ORACLE-EASTERN (01 ~ 03)
  {
    id: 'iching',
    no: 'ORACLE-EASTERN-01',
    category: 'ORACLE-EASTERN',
    nameKo: '주역 대연설시',
    nameEn: 'I Ching Yarrow Stalks',
    desc: '주역 계사전 정통 대연지수 50 시초 18변 분이·괘일·설시·귀기 비대칭 확률 시뮬레이션 및 3D 시초 분책 무대.',
  },
  {
    id: 'liuyao',
    no: 'ORACLE-EASTERN-02',
    category: 'ORACLE-EASTERN',
    nameKo: '육효 문왕괘',
    nameEn: 'Liu Yao Wen Wang Gua',
    desc: '건륭통보 3전 6척 3D 강체 물리 시뮬레이션, 경방 팔궁 납갑·세응·육친·육신·복신·공망·월건·일진 정밀 장괘.',
  },
  {
    id: 'meihua',
    no: 'ORACLE-EASTERN-03',
    category: 'ORACLE-EASTERN',
    nameKo: '매화역수',
    nameEn: 'Mei Hua Yi Shu',
    desc: '소강절 선천역학 기반 시공간·난수 기괘, 본괘·호괘·지괘 도출 및 체괘·용괘 오행 생극비화와 3괘 산책 시뮬레이션.',
  },
  // ORACLE-WESTERN (01 ~ 08)
  {
    id: 'tarot',
    no: 'ORACLE-WESTERN-01',
    category: 'ORACLE-WESTERN',
    nameKo: '웨이트 타로',
    nameEn: 'Rider-Waite-Smith Tarot',
    desc: '78장 정통 RWS 타로 덱 셔플, 켈틱 크로스·3카드·호스슈 스프레드, 원소 위계(Elemental Dignities) 및 황금새벽회 조응.',
  },
  {
    id: 'runes',
    no: 'ORACLE-WESTERN-02',
    category: 'ORACLE-WESTERN',
    nameKo: '엘더 푸타크 룬',
    nameEn: 'Elder Futhark Runes',
    desc: '고대 게르만 24 엘더 푸타크 룬 원석 3D 물리 투척(노른 3룬·오딘 단룬·5룬 십자·9세계 캐스팅) 및 에트 분석.',
  },
  {
    id: 'astrodice',
    no: 'ORACLE-WESTERN-03',
    category: 'ORACLE-WESTERN',
    nameKo: '점성술 주사위',
    nameEn: 'Astrological Dice',
    desc: '12행성·노드, 12황도 별자리, 12하우스 정십이면체(3×d12) 3D 강체 물리 투척 및 고전 디그니티·성좌 조합 분석.',
  },
  {
    id: 'lenormand',
    no: 'ORACLE-WESTERN-04',
    category: 'ORACLE-WESTERN',
    nameKo: '레노먼드',
    nameEn: 'Petit Lenormand',
    desc: '36장 프티 레노먼드 36장 그랑 타블로(8×4+4 / 9×4), 9카드 박스, 성별 연동 시그니피케이터 및 나이트·미러링 기법.',
  },
  {
    id: 'geomancy',
    no: 'ORACLE-WESTERN-05',
    category: 'ORACLE-WESTERN',
    nameKo: '중세 지오맨시',
    nameEn: 'Medieval Geomancy',
    desc: '16 지오맨틱 피겨 생성, 4모(Mothers)·4녀(Daughters)·4질(Nieces)·양 증인·재판관·화해자 쉴드 차트 및 12하우스 배치.',
  },
  {
    id: 'kipper',
    no: 'ORACLE-WESTERN-06',
    category: 'ORACLE-WESTERN',
    nameKo: '킵퍼 카드',
    nameEn: 'Kipper Wahrsagekarten',
    desc: '19세기 독일 정통 36장 킵퍼 카드 9×4 그랑 타블로, 성별 연동 주인물 시선 방향(시선 앞·뒤·머리 위·발 아래) 판독.',
  },
  {
    id: 'playing-cards',
    no: 'ORACLE-WESTERN-07',
    category: 'ORACLE-WESTERN',
    nameKo: '플레잉 카드',
    nameEn: '52-Card Cartomancy',
    desc: '52장(조커 선택 54장) 카토만시 덱, 수트 우세도·동수 페어/트립스 패턴 및 3카드·5카드·9카드 스퀘어 리딩.',
  },
  {
    id: 'astragaloi',
    no: 'ORACLE-WESTERN-08',
    category: 'ORACLE-WESTERN',
    nameKo: '아스트라갈로만시',
    nameEn: 'Greek Astragalomancy',
    desc: '고대 그리스 소아시아 비문 정통 5개 복사뼈 주사위(Astragaloi) 비대칭 면 확률(1·3·4·6) 3D 물리 투척 및 56 신탁 매칭.',
  },
];

// Target ALL project source modules under /src/ (main.js, router, store, UI controllers, engines, visual),
// strictly excluding node_modules / vendor chunks.
const SRC_OBFUSCATION_PATH_RE = /\/src\//;
const VISUAL_MODULE_PATH_RE = /\/src\/visual\//;

const BASE_OBFUSCATOR_OPTIONS = {
  compact: true,
  identifierNamesGenerator: 'mangled-shuffled',
  ignoreImports: true,
  numbersToExpressions: true,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 4,
  stringArray: true,
  stringArrayEncoding: ['rc4'],
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayThreshold: 1,
  stringArrayWrappersChainedCalls: true,
  stringArrayWrappersCount: 2,
  stringArrayWrappersType: 'function',
  transformObjectKeys: true,
  // Force RC4 stringArray extraction for all Non-ASCII literals (even 1~2 chars like "갑", "염정", "甲")
  // and 2+ char identifiers/chunks while avoiding 1-byte ASCII RC4 keyspace collisions.
  forceTransformStrings: ['[^\\x00-\\x7F]', '[\\x00-\\x7F]{2,}'],
  unicodeEscapeSequence: false,
  sourceMap: false,
};

function isMetaPropertyChain(node) {
  let cur = node;
  while (cur) {
    if (cur.type === 'MetaProperty') return true;
    if (cur.type === 'MemberExpression') cur = cur.object;
    else break;
  }
  return false;
}

/**
 * Splits strings > 4 code points into <= 4-char chunks without producing 1-byte ASCII tail chunks
 * (for n >= 6, partitions exclusively into 4-char and 3-char chunks; for n === 5, 3 + 2).
 */
function splitIntoChunkExpr(str) {
  const chars = Array.from(str);
  const n = chars.length;
  if (n <= 4) return JSON.stringify(str);
  if (n === 5) {
    return `(${JSON.stringify(chars.slice(0, 3).join(''))}+${JSON.stringify(
      chars.slice(3).join('')
    )})`;
  }

  let threes = 0;
  let rem = n;
  while (rem % 4 !== 0) {
    threes += 1;
    rem -= 3;
  }
  const sizes = [];
  for (let i = 0; i < rem / 4; i += 1) sizes.push(4);
  for (let i = 0; i < threes; i += 1) sizes.push(3);

  const parts = [];
  let cursor = 0;
  for (const sz of sizes) {
    parts.push(JSON.stringify(chars.slice(cursor, cursor + sz).join('')));
    cursor += sz;
  }
  return `(${parts.join('+')})`;
}

/**
 * Pre-transforms module AST prior to `javascript-obfuscator` so Zero-Plaintext is guaranteed even for:
 * 1. 1~2 char Hangul/Hanja literals & split-string tail chunks.
 * 2. Object literal / destructuring / class property keys inside expressions with function calls.
 * 3. Non-tagged template literals & non-ASCII member accesses / RegExp literals.
 */
function preTransformZeroPlaintext(code) {
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });

  function renderRange(start, end, childEdits) {
    let res = '';
    let cursor = start;
    for (const e of childEdits) {
      res += code.slice(cursor, e.start) + e.text;
      cursor = e.end;
    }
    res += code.slice(cursor, end);
    return res;
  }

  function transformNode(node, parent) {
    if (!node || typeof node !== 'object') return [];

    const childEdits = [];
    for (const k of Object.keys(node)) {
      if (k === 'start' || k === 'end') continue;
      const child = node[k];
      if (Array.isArray(child)) {
        for (const item of child) {
          if (item && typeof item.type === 'string') {
            childEdits.push(...transformNode(item, node));
          }
        }
      } else if (child && typeof child.type === 'string') {
        childEdits.push(...transformNode(child, node));
      }
    }
    childEdits.sort((a, b) => a.start - b.start);

    // 1. Non-tagged TemplateLiteral -> chunked binary concatenation
    if (node.type === 'TemplateLiteral' && parent?.type !== 'TaggedTemplateExpression') {
      const terms = [];
      for (let i = 0; i < node.quasis.length; i += 1) {
        const qVal = node.quasis[i].value.cooked ?? node.quasis[i].value.raw;
        if (qVal.length > 0 || (node.quasis.length === 1 && terms.length === 0)) {
          terms.push(splitIntoChunkExpr(qVal));
        }
        if (i < node.expressions.length) {
          const expr = node.expressions[i];
          const exprEdits = childEdits.filter((e) => e.start >= expr.start && e.end <= expr.end);
          const exprCode = renderRange(expr.start, expr.end, exprEdits);
          terms.push(`String(${exprCode})`);
        }
      }
      const replacement =
        terms.length === 0 ? '""' : terms.length === 1 ? terms[0] : `(${terms.join('+')})`;
      return [{ start: node.start, end: node.end, text: replacement }];
    }

    // 2. Non-computed MemberExpression with non-ASCII property (e.g. shensha.천마 -> shensha["천마"])
    if (
      node.type === 'MemberExpression' &&
      !node.computed &&
      node.property.type === 'Identifier' &&
      !isMetaPropertyChain(node) &&
      /[^\x00-\x7F]/.test(node.property.name)
    ) {
      const propExpr = `[${splitIntoChunkExpr(node.property.name)}]`;
      const objEdits = childEdits.filter((e) => e.end <= node.object.end);
      if (node.optional) {
        return [
          ...objEdits,
          { start: node.property.start, end: node.property.end, text: propExpr },
        ];
      }
      const dotIdx = code.lastIndexOf('.', node.property.start - 1);
      return [...objEdits, { start: dotIdx, end: node.property.end, text: propExpr }];
    }

    // 3. ObjectExpression, ObjectPattern, MethodDefinition, PropertyDefinition non-computed keys
    if (
      (node.type === 'Property' ||
        node.type === 'MethodDefinition' ||
        node.type === 'PropertyDefinition') &&
      !node.computed
    ) {
      const key = node.key;
      let keyName = null;
      if (key.type === 'Identifier') keyName = key.name;
      else if (key.type === 'Literal' && typeof key.value === 'string') keyName = key.value;

      const isCtor = node.type === 'MethodDefinition' && node.kind === 'constructor';
      const isProto =
        node.type === 'Property' && keyName === '__proto__' && parent?.type === 'ObjectExpression';
      const isPrivate = key.type === 'PrivateIdentifier';

      if (keyName !== null && !isCtor && !isProto && !isPrivate) {
        const cpLen = Array.from(keyName).length;
        const keyExpr =
          cpLen < 3
            ? `[[${JSON.stringify(keyName)}][0]]`
            : `[${splitIntoChunkExpr(keyName)}]`;
        const nonKeyEdits = childEdits.filter((e) => e.start >= key.end || e.end <= key.start);
        if (node.type === 'Property' && node.shorthand) {
          return [{ start: key.start, end: key.start, text: `${keyExpr}: ` }, ...nonKeyEdits];
        }
        return [{ start: key.start, end: key.end, text: keyExpr }, ...nonKeyEdits];
      }
    }

    // 4. RegExp literal containing non-ASCII characters -> new RegExp(pattern, flags)
    if (node.type === 'Literal' && node.regex && /[^\x00-\x7F]/.test(node.regex.pattern)) {
      const patExpr = splitIntoChunkExpr(node.regex.pattern);
      const flagsExpr = node.regex.flags ? `, ${splitIntoChunkExpr(node.regex.flags)}` : '';
      return [{ start: node.start, end: node.end, text: `(new RegExp(${patExpr}${flagsExpr}))` }];
    }

    // 5. String literals > 4 code points -> Frobenius 3-4 pre-chunked
    if (node.type === 'Literal' && typeof node.value === 'string') {
      const isImportExportSource =
        (parent?.type === 'ImportDeclaration' ||
          parent?.type === 'ExportNamedDeclaration' ||
          parent?.type === 'ExportAllDeclaration') &&
        parent.source === node;
      const isPropKey =
        (parent?.type === 'Property' ||
          parent?.type === 'MethodDefinition' ||
          parent?.type === 'PropertyDefinition') &&
        !parent.computed &&
        parent.key === node;
      const isDirective =
        parent?.type === 'ExpressionStatement' && typeof parent.directive === 'string';

      if (
        !isImportExportSource &&
        !isPropKey &&
        !isDirective &&
        Array.from(node.value).length > 4
      ) {
        return [{ start: node.start, end: node.end, text: splitIntoChunkExpr(node.value) }];
      }
    }

    return childEdits;
  }

  const allEdits = transformNode(ast, null);
  return renderRange(0, code.length, allEdits);
}

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceHeadSeo(html, { title, description, canonicalUrl, jsonLdObj }) {
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const safeUrl = escapeHtmlAttr(canonicalUrl);
  const jsonLdText = JSON.stringify(jsonLdObj);

  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeUrl}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeUrl}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<script\s+id="seo-jsonld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="seo-jsonld" type="application/ld+json">${jsonLdText}</script>`
  );
  return out;
}

function swissephAssetsPlugin() {
  return {
    name: 'swisseph-wasm-assets',
    generateBundle() {
      const wasmDir = path.resolve(process.cwd(), 'node_modules/swisseph-wasm/wasm');
      for (const fileName of ['swisseph.wasm', 'swisseph.data']) {
        const fullPath = path.join(wasmDir, fileName);
        if (fs.existsSync(fullPath)) {
          this.emitFile({
            type: 'asset',
            fileName: `wasm/${fileName}`,
            source: fs.readFileSync(fullPath),
          });
        }
      }
    },
  };
}

function selectiveCoreObfuscationPlugin() {
  return {
    name: 'selective-core-obfuscation',
    apply: 'build',
    enforce: 'post',
    async transform(code, id) {
      if (!id || id.startsWith('\0')) return null;

      const cleanId = id.split('?')[0].replace(/\\/g, '/');
      if (
        cleanId.includes('/node_modules/') ||
        !SRC_OBFUSCATION_PATH_RE.test(cleanId) ||
        !/\.[cm]?js$/i.test(cleanId)
      ) {
        return null;
      }

      const stripped = await terserMinify(code, {
        module: true,
        compress: {
          drop_console: true,
          drop_debugger: true,
        },
        mangle: false,
        format: {
          comments: false,
        },
      });

      const preparedCode = preTransformZeroPlaintext(stripped.code || code);
      const isVisualModule = VISUAL_MODULE_PATH_RE.test(cleanId);

      // Differential profile: preserve 60fps Three.js / Cannon-es loop performance in /src/visual/
      const obfuscatorOptions = isVisualModule
        ? {
            ...BASE_OBFUSCATOR_OPTIONS,
            controlFlowFlattening: false,
            deadCodeInjection: false,
          }
        : {
            ...BASE_OBFUSCATOR_OPTIONS,
            controlFlowFlattening: true,
            controlFlowFlatteningThreshold: 0.75,
            deadCodeInjection: true,
            deadCodeInjectionThreshold: 0.3,
          };

      const obfuscated = JavaScriptObfuscator.obfuscate(preparedCode, obfuscatorOptions);

      return {
        code: obfuscated.getObfuscatedCode(),
        map: null,
      };
    },
  };
}

function seoStaticPagesPlugin() {
  let outDir = 'dist';
  return {
    name: 'if4ever-seo-static-pages',
    apply: 'build',
    configResolved(resolved) {
      outDir = path.resolve(resolved.root, resolved.build.outDir);
    },
    closeBundle() {
      const rootIndexPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(rootIndexPath)) return;

      const baseHtml = fs.readFileSync(rootIndexPath, 'utf8');
      const todayIso = new Date().toISOString().slice(0, 10);

      // 1. Enrich root index.html JSON-LD with ItemList of all 26 clean URLs
      const rootJsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': `${SITE_ORIGIN}/#website`,
            name: 'IF4EVER',
            url: `${SITE_ORIGIN}/`,
            inLanguage: 'ko-KR',
            description:
              '동서양 명리·점성·오라클 무손실 원시 데이터 아카이브 및 3D 리추얼 물리 연산 엔진',
          },
          {
            '@type': 'ItemList',
            name: 'IF4EVER 26대 점술·오라클 엔진 목록',
            numberOfItems: SEO_ROUTES.length,
            itemListElement: SEO_ROUTES.map((route, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: `${route.no}-${route.nameKo} (${route.nameEn})`,
              url: `${SITE_ORIGIN}/${route.id}`,
            })),
          },
        ],
      };

      const enrichedRootHtml = replaceHeadSeo(baseHtml, {
        title: 'IF4EVER',
        description:
          '사주팔자, 자미두수, 기문둔갑, 대육임, 서양·베딕 점성술부터 주역 대연설시, 육효 문왕괘 3D 동전 투척, 웨이트 타로, 레노먼드, 지오맨시까지 26대 정통 역학·오라클 원시 데이터를 무손실 연산하는 IF4EVER 통합 엔진.',
        canonicalUrl: `${SITE_ORIGIN}/`,
        jsonLdObj: rootJsonLd,
      });
      fs.writeFileSync(rootIndexPath, enrichedRootHtml, 'utf8');

      // 2. Generate SPA fallback 404.html (Cloudflare Workers uses wrangler.jsonc assets.not_found_handling instead of _redirects)
      fs.writeFileSync(path.join(outDir, '404.html'), enrichedRootHtml, 'utf8');
      const legacyRedirectsPath = path.join(outDir, '_redirects');
      if (fs.existsSync(legacyRedirectsPath)) {
        fs.unlinkSync(legacyRedirectsPath);
      }

      // 3. Generate dedicated static HTML for each of the 26 clean URLs (/saju, /tarot, /liuyao, ...)
      for (const route of SEO_ROUTES) {
        const canonicalUrl = `${SITE_ORIGIN}/${route.id}`;
        const pageTitle = `${route.no}-${route.nameKo} (${route.nameEn}) | IF4EVER`;
        const pageDesc = `${route.desc} IF4EVER 무손실 원시 데이터 아카이브.`;

        const routeJsonLd = {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              name: `${route.no}-${route.nameKo} (${route.nameEn})`,
              applicationCategory: 'LifestyleApplication',
              operatingSystem: 'Web',
              inLanguage: 'ko-KR',
              url: canonicalUrl,
              description: pageDesc,
              isPartOf: {
                '@type': 'WebSite',
                name: 'IF4EVER',
                url: `${SITE_ORIGIN}/`,
              },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'IF4EVER',
                  item: `${SITE_ORIGIN}/`,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: `${route.no}-${route.nameKo}`,
                  item: canonicalUrl,
                },
              ],
            },
          ],
        };

        let routeHtml = replaceHeadSeo(baseHtml, {
          title: pageTitle,
          description: pageDesc,
          canonicalUrl,
          jsonLdObj: routeJsonLd,
        });

        const noscriptSummary = `<noscript><section class="seo-noscript-summary"><h1>${escapeHtmlAttr(
          `${route.no}-${route.nameKo} (${route.nameEn})`
        )}</h1><p>${escapeHtmlAttr(pageDesc)}</p><p><a href="/">IF4EVER 전체 26대 디렉토리 보기</a></p></section></noscript>`;
        routeHtml = routeHtml.replace(/<body([^>]*)>/i, `<body$1>${noscriptSummary}`);

        const routeDir = path.join(outDir, route.id);
        fs.mkdirSync(routeDir, { recursive: true });
        fs.writeFileSync(path.join(routeDir, 'index.html'), routeHtml, 'utf8');
      }

      // 4. Generate sitemap.xml with clean URLs (no /#/)
      const sitemapUrls = [
        `  <url>\n    <loc>${SITE_ORIGIN}/</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
        ...SEO_ROUTES.map(
          (route) =>
            `  <url>\n    <loc>${SITE_ORIGIN}/${route.id}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
        ),
      ];
      const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.join('\n')}\n</urlset>\n`;
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8');
    },
  };
}

export default defineConfig({
  appType: 'spa',
  plugins: [swissephAssetsPlugin(), selectiveCoreObfuscationPlugin(), seoStaticPagesPlugin()],
  optimizeDeps: {
    exclude: ['swisseph-wasm'],
  },
  assetsInclude: ['**/*.wasm', '**/*.data'],
  preview: {
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
  build: {
    target: 'esnext',
    sourcemap: false,
    minify: 'terser',
    chunkSizeWarningLimit: 3000,
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        evaluate: false,
      },
      format: {
        comments: false,
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          if (normalizedId.includes('/node_modules/')) {
            return 'vendor';
          }
        },
      },
    },
  },
});
