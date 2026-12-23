/* 핵심 개념을 그림으로 보여 주는 인라인 SVG 모음.
 * 외부 이미지 없이 오프라인(PWA)에서도 선명하게 보이고, 아이패드에서도 또렷합니다.
 * 단원 id(m32-math-2 등) → 그림 배열. app.js의 핵심 개념 칸에서 불러 그립니다. */
(function () {
  'use strict';

  var DIAGRAMS = {};

  /* ── 초4~6 수학 ─────────────────────────── */

  DIAGRAMS['math-2'] = [{
    id: 'triangle-angle-sum',
    title: '삼각형의 세 각의 합 = 180°',
    caption: '세 각을 이어 붙이면 곧은 각(180°)이 돼요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 190" role="img" aria-label="삼각형의 세 각의 합은 180도">' +
      '<rect x="0" y="0" width="360" height="190" rx="14" fill="#FFFDF8"/>' +
      '<polygon points="60,150 300,150 180,40" fill="#E7F0F5" stroke="#3F7391" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M84 150 A24 24 0 0 0 77.7 133.8" fill="none" stroke="#D9622F" stroke-width="2.5"/>' +
      '<path d="M276 150 A24 24 0 0 1 282.3 133.8" fill="none" stroke="#3F7391" stroke-width="2.5"/>' +
      '<path d="M197.7 56.2 A24 24 0 0 1 162.3 56.2" fill="none" stroke="#4C8A62" stroke-width="2.5"/>' +
      '<text x="100" y="137" font-size="14" font-weight="700" fill="#D9622F" text-anchor="middle">60°</text>' +
      '<text x="260" y="137" font-size="14" font-weight="700" fill="#3F7391" text-anchor="middle">70°</text>' +
      '<text x="180" y="80" font-size="14" font-weight="700" fill="#4C8A62" text-anchor="middle">50°</text>' +
      '<text x="180" y="24" font-size="13" font-weight="700" fill="#2E3436" text-anchor="middle">세 각의 합 = 180°</text>' +
      '<text x="180" y="180" font-size="13" font-weight="600" fill="#4E565A" text-anchor="middle">60° + 70° + 50° = 180°</text>' +
      '</svg>'
  }];

  DIAGRAMS['math-4'] = [{
    id: 'quad-angle-sum',
    title: '사각형의 네 각의 합 = 360°',
    caption: '대각선으로 나누면 삼각형 2개예요. 180° × 2 = 360°.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 190" role="img" aria-label="사각형의 네 각의 합은 360도">' +
      '<rect x="0" y="0" width="360" height="190" rx="14" fill="#FFFDF8"/>' +
      '<polygon points="50,140 150,40 310,80 280,160" fill="#E7F0F5" stroke="#3F7391" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<line x1="50" y1="140" x2="310" y2="80" stroke="#D9622F" stroke-width="2" stroke-dasharray="6 5"/>' +
      '<text x="78" y="134" font-size="12.5" font-weight="700" fill="#D9622F" text-anchor="middle">80°</text>' +
      '<text x="158" y="72" font-size="12.5" font-weight="700" fill="#3F7391" text-anchor="middle">100°</text>' +
      '<text x="284" y="98" font-size="12.5" font-weight="700" fill="#4C8A62" text-anchor="middle">70°</text>' +
      '<text x="264" y="142" font-size="12.5" font-weight="700" fill="#B3812E" text-anchor="middle">110°</text>' +
      '<text x="180" y="22" font-size="13" font-weight="700" fill="#2E3436" text-anchor="middle">네 각의 합 = 360°</text>' +
      '<text x="180" y="183" font-size="12" font-weight="600" fill="#4E565A" text-anchor="middle">삼각형 2개 · 180° × 2 = 360°</text>' +
      '</svg>'
  }];

  DIAGRAMS['51-math-4'] = [{
    id: 'fraction-compare',
    title: '분수의 크기 비교 — 1/2 < 2/3',
    caption: '같은 크기로 통분해 봐요. 1/2 = 3/6, 2/3 = 4/6이에요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 180" role="img" aria-label="1/2과 2/3의 크기 비교">' +
      '<rect x="0" y="0" width="360" height="180" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="22" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">같은 크기 막대로 나눠 비교해요</text>' +
      '<rect x="40" y="42" width="140" height="30" fill="#D9622F"/>' +
      '<rect x="180" y="42" width="140" height="30" fill="#EFEBE2"/>' +
      '<rect x="40" y="42" width="280" height="30" fill="none" stroke="#3F7391" stroke-width="1.8"/>' +
      '<line x1="180" y1="42" x2="180" y2="72" stroke="#3F7391" stroke-width="1.8"/>' +
      '<text x="110" y="62" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="middle">1/2</text>' +
      '<rect x="40" y="88" width="186.7" height="30" fill="#3F7391"/>' +
      '<rect x="226.7" y="88" width="93.3" height="30" fill="#EFEBE2"/>' +
      '<rect x="40" y="88" width="280" height="30" fill="none" stroke="#3F7391" stroke-width="1.8"/>' +
      '<line x1="226.7" y1="88" x2="226.7" y2="118" stroke="#3F7391" stroke-width="1.8"/>' +
      '<text x="133" y="108" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="middle">2/3</text>' +
      '<text x="180" y="150" font-size="13" font-weight="700" fill="#2E3436" text-anchor="middle">1/2 = 3/6,  2/3 = 4/6  →  1/2 &lt; 2/3</text>' +
      '</svg>'
  }];

  DIAGRAMS['51-math-6'] = [{
    id: 'rectangle-area-perimeter',
    title: '직사각형의 넓이와 둘레',
    caption: '넓이는 안쪽 전체(가로 × 세로), 둘레는 네 변 길이의 합이에요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 190" role="img" aria-label="직사각형의 넓이와 둘레">' +
      '<rect x="0" y="0" width="360" height="190" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="22" font-size="13" font-weight="700" fill="#2E3436" text-anchor="middle">가로 8cm, 세로 5cm인 직사각형</text>' +
      '<rect x="50" y="52" width="200" height="98" fill="#E7F0F5" stroke="#3F7391" stroke-width="2.5"/>' +
      '<text x="150" y="42" font-size="12.5" font-weight="700" fill="#3F7391" text-anchor="middle">가로 8cm</text>' +
      '<text x="284" y="106" font-size="12.5" font-weight="700" fill="#3F7391" text-anchor="middle">세로 5cm</text>' +
      '<text x="150" y="96" font-size="13" font-weight="700" fill="#2E3436" text-anchor="middle">넓이 = 8 × 5 = 40cm²</text>' +
      '<text x="150" y="120" font-size="12" font-weight="600" fill="#4E565A" text-anchor="middle">둘레 = (8 + 5) × 2 = 26cm</text>' +
      '<text x="180" y="178" font-size="11.5" fill="#6E7C85" text-anchor="middle">넓이는 안쪽 전체, 둘레는 가장자리 길이의 합</text>' +
      '</svg>'
  }];

  DIAGRAMS['61-math-4'] = [{
    id: 'ratio-bar-model',
    title: '비와 비율 — 2 : 3 막대 모델',
    caption: '기준량은 ‘~에 대한’, ‘~의’ 앞에 있는 양이에요. 비율 = 2 ÷ 3 = 2/3.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 170" role="img" aria-label="비 2 대 3 막대 모델">' +
      '<rect x="0" y="0" width="360" height="170" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="22" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">비 2 : 3 — 막대 5칸 중 2칸과 3칸</text>' +
      '<text x="94" y="50" font-size="12" font-weight="700" fill="#D9622F" text-anchor="middle">비교하는 양 2</text>' +
      '<text x="229" y="50" font-size="12" font-weight="700" fill="#3F7391" text-anchor="middle">기준량 3</text>' +
      '<rect x="40" y="62" width="108" height="40" fill="#D9622F"/>' +
      '<rect x="148" y="62" width="162" height="40" fill="#3F7391"/>' +
      '<rect x="40" y="62" width="270" height="40" fill="none" stroke="#2F5A73" stroke-width="1.8"/>' +
      '<line x1="94" y1="62" x2="94" y2="102" stroke="#FFFDF8" stroke-width="1.8"/>' +
      '<line x1="148" y1="62" x2="148" y2="102" stroke="#FFFDF8" stroke-width="2"/>' +
      '<line x1="202" y1="62" x2="202" y2="102" stroke="#FFFDF8" stroke-width="1.8"/>' +
      '<line x1="256" y1="62" x2="256" y2="102" stroke="#FFFDF8" stroke-width="1.8"/>' +
      '<text x="180" y="132" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">비율 = 비교하는 양 ÷ 기준량 = 2 ÷ 3 = 2/3 ≈ 66.7%</text>' +
      '<text x="180" y="155" font-size="11.5" fill="#6E7C85" text-anchor="middle">기준량은 ‘~에 대한’, ‘~의’ 앞에 있는 양</text>' +
      '</svg>'
  }];

  DIAGRAMS['62-math-5'] = [{
    id: 'circle-circumference-area',
    title: '원주와 원의 넓이 (반지름 5cm)',
    caption: '원주 = 지름 × 원주율, 넓이 = 반지름 × 반지름 × 원주율이에요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 205" role="img" aria-label="반지름 5센티미터인 원의 원주와 넓이">' +
      '<rect x="0" y="0" width="360" height="205" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="20" font-size="13" font-weight="700" fill="#2E3436" text-anchor="middle">원주와 원의 넓이</text>' +
      '<circle cx="100" cy="112" r="62" fill="#E7F0F5" stroke="#3F7391" stroke-width="2.5"/>' +
      '<line x1="100" y1="112" x2="162" y2="112" stroke="#D9622F" stroke-width="2.5"/>' +
      '<circle cx="100" cy="112" r="3.5" fill="#D9622F"/>' +
      '<text x="100" y="100" font-size="11.5" font-weight="700" fill="#D9622F" text-anchor="middle">반지름 5cm</text>' +
      '<text x="100" y="190" font-size="11.5" fill="#6E7C85" text-anchor="middle">원주율 π ≈ 3.14</text>' +
      '<text x="185" y="64" font-size="12" font-weight="700" fill="#2E3436">원주 = 지름 × 원주율</text>' +
      '<text x="185" y="86" font-size="12" fill="#4E565A">= 10 × 3.14 = 31.4cm</text>' +
      '<text x="185" y="120" font-size="12" font-weight="700" fill="#2E3436">넓이 = 반지름² × 원주율</text>' +
      '<text x="185" y="142" font-size="12" fill="#4E565A">= 5 × 5 × 3.14</text>' +
      '<text x="185" y="164" font-size="12" fill="#4E565A">= 78.5cm²</text>' +
      '</svg>'
  }];

  /* ── 초4~6 과학 ─────────────────────────── */

  DIAGRAMS['51-science-1'] = [{
    id: 'strata-fossils',
    title: '지층과 화석 — 아래가 더 오래되었다',
    caption: '지층은 아래에서 위로 쌓여요. 화석은 주로 퇴적암에서 발견돼요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 215" role="img" aria-label="지층은 아래가 오래되고 위가 최근이며 화석이 들어 있다">' +
      '<rect x="0" y="0" width="360" height="215" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="18" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">지층과 화석 — 아래가 더 오래되었어요</text>' +
      '<rect x="70" y="34" width="160" height="38" fill="#E9D8B8"/>' +
      '<rect x="70" y="72" width="160" height="38" fill="#D8C49A"/>' +
      '<rect x="70" y="110" width="160" height="38" fill="#C2B08A"/>' +
      '<rect x="70" y="148" width="160" height="38" fill="#A99A7A"/>' +
      '<rect x="70" y="34" width="160" height="152" fill="none" stroke="#8A7A5C" stroke-width="1.8"/>' +
      '<line x1="70" y1="72" x2="230" y2="72" stroke="#8A7A5C" stroke-width="1.5"/>' +
      '<line x1="70" y1="110" x2="230" y2="110" stroke="#8A7A5C" stroke-width="1.5"/>' +
      '<line x1="70" y1="148" x2="230" y2="148" stroke="#8A7A5C" stroke-width="1.5"/>' +
      '<circle cx="105" cy="53" r="7" fill="#FFFDF8" stroke="#6B4F2A" stroke-width="2"/>' +
      '<circle cx="105" cy="53" r="2.5" fill="#6B4F2A"/>' +
      '<circle cx="190" cy="91" r="7" fill="#FFFDF8" stroke="#6B4F2A" stroke-width="2"/>' +
      '<circle cx="190" cy="91" r="2.5" fill="#6B4F2A"/>' +
      '<circle cx="115" cy="129" r="7" fill="#FFFDF8" stroke="#6B4F2A" stroke-width="2"/>' +
      '<circle cx="115" cy="129" r="2.5" fill="#6B4F2A"/>' +
      '<circle cx="185" cy="167" r="7" fill="#FFFDF8" stroke="#6B4F2A" stroke-width="2"/>' +
      '<circle cx="185" cy="167" r="2.5" fill="#6B4F2A"/>' +
      '<line x1="285" y1="180" x2="285" y2="54" stroke="#3F7391" stroke-width="2.5"/>' +
      '<polygon points="279,56 291,56 285,42" fill="#3F7391"/>' +
      '<text x="302" y="58" font-size="11" fill="#6E7C85">위</text>' +
      '<text x="302" y="76" font-size="12.5" font-weight="700" fill="#3F7391">최근</text>' +
      '<text x="302" y="156" font-size="11" fill="#6E7C85">아래</text>' +
      '<text x="302" y="174" font-size="12.5" font-weight="700" fill="#B3812E">오래됨</text>' +
      '<text x="180" y="207" font-size="11" fill="#6E7C85" text-anchor="middle">화석은 주로 퇴적암에서 발견돼요</text>' +
      '</svg>'
  }];

  DIAGRAMS['62-science-3'] = [{
    id: 'series-parallel-circuits',
    title: '직렬 연결과 병렬 연결',
    caption: '직렬은 전구가 어둡고 하나가 꺼지면 둘 다 꺼져요. 병렬은 더 밝고 하나가 꺼져도 다른 전구는 켜져요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 215" role="img" aria-label="직렬 연결과 병렬 연결 회로 비교">' +
      '<rect x="0" y="0" width="360" height="215" rx="14" fill="#FFFDF8"/>' +
      '<line x1="180" y1="26" x2="180" y2="208" stroke="#E6E2D9" stroke-width="1.5" stroke-dasharray="4 4"/>' +
      '<text x="90" y="20" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">직렬 연결</text>' +
      '<text x="270" y="20" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">병렬 연결</text>' +
      '<path d="M40 60 H140 V160 H92" fill="none" stroke="#4E565A" stroke-width="2.5"/>' +
      '<path d="M70 160 H40 V60" fill="none" stroke="#4E565A" stroke-width="2.5"/>' +
      '<line x1="78" y1="148" x2="78" y2="172" stroke="#2E3436" stroke-width="2.5"/>' +
      '<line x1="86" y1="154" x2="86" y2="166" stroke="#2E3436" stroke-width="2.5"/>' +
      '<circle cx="72" cy="60" r="11" fill="#FFF3C4" stroke="#B3812E" stroke-width="2.5"/>' +
      '<line x1="67" y1="55" x2="77" y2="65" stroke="#B3812E" stroke-width="1.6"/>' +
      '<line x1="77" y1="55" x2="67" y2="65" stroke="#B3812E" stroke-width="1.6"/>' +
      '<circle cx="112" cy="60" r="11" fill="#FFF3C4" stroke="#B3812E" stroke-width="2.5"/>' +
      '<line x1="107" y1="55" x2="117" y2="65" stroke="#B3812E" stroke-width="1.6"/>' +
      '<line x1="117" y1="55" x2="107" y2="65" stroke="#B3812E" stroke-width="1.6"/>' +
      '<text x="90" y="188" font-size="11" fill="#4E565A" text-anchor="middle">전구가 더 어둡다</text>' +
      '<text x="90" y="204" font-size="10.5" fill="#6E7C85" text-anchor="middle">하나가 꺼지면 둘 다 꺼짐</text>' +
      '<path d="M210 60 H330 V160 H305" fill="none" stroke="#4E565A" stroke-width="2.5"/>' +
      '<path d="M285 160 H210 V60" fill="none" stroke="#4E565A" stroke-width="2.5"/>' +
      '<line x1="270" y1="60" x2="270" y2="160" stroke="#4E565A" stroke-width="2.5"/>' +
      '<line x1="298" y1="148" x2="298" y2="172" stroke="#2E3436" stroke-width="2.5"/>' +
      '<line x1="290" y1="154" x2="290" y2="166" stroke="#2E3436" stroke-width="2.5"/>' +
      '<circle cx="270" cy="110" r="11" fill="#FFF3C4" stroke="#B3812E" stroke-width="2.5"/>' +
      '<line x1="265" y1="105" x2="275" y2="115" stroke="#B3812E" stroke-width="1.6"/>' +
      '<line x1="275" y1="105" x2="265" y2="115" stroke="#B3812E" stroke-width="1.6"/>' +
      '<circle cx="330" cy="110" r="11" fill="#FFF3C4" stroke="#B3812E" stroke-width="2.5"/>' +
      '<line x1="325" y1="105" x2="335" y2="115" stroke="#B3812E" stroke-width="1.6"/>' +
      '<line x1="335" y1="105" x2="325" y2="115" stroke="#B3812E" stroke-width="1.6"/>' +
      '<text x="270" y="188" font-size="11" fill="#4E565A" text-anchor="middle">전구가 더 밝다</text>' +
      '<text x="270" y="204" font-size="10.5" fill="#6E7C85" text-anchor="middle">하나가 꺼져도 다른 전구는 켜짐</text>' +
      '</svg>'
  }];

  DIAGRAMS['61-science-3'] = [{
    id: 'photosynthesis',
    title: '광합성 — 햇빛 + 물 + 이산화 탄소 → 양분 + 산소',
    caption: '잎의 엽록소에서 빛을 이용해 양분(녹말)과 산소를 만들어요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 200" role="img" aria-label="식물의 광합성: 햇빛과 물과 이산화 탄소로 양분과 산소를 만든다">' +
      '<rect x="0" y="0" width="360" height="200" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="18" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">광합성: 햇빛으로 양분과 산소를 만들어요</text>' +
      '<circle cx="44" cy="52" r="14" fill="#FFE29A" stroke="#D9622F" stroke-width="2"/>' +
      '<line x1="44" y1="30" x2="44" y2="24" stroke="#D9622F" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="44" y1="74" x2="44" y2="80" stroke="#D9622F" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="22" y1="52" x2="16" y2="52" stroke="#D9622F" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="66" y1="52" x2="72" y2="52" stroke="#D9622F" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="29" y1="37" x2="25" y2="33" stroke="#D9622F" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="59" y1="67" x2="63" y2="71" stroke="#D9622F" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="59" y1="37" x2="63" y2="33" stroke="#D9622F" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="29" y1="67" x2="25" y2="71" stroke="#D9622F" stroke-width="2" stroke-linecap="round"/>' +
      '<text x="44" y="94" font-size="11" font-weight="700" fill="#D9622F" text-anchor="middle">햇빛</text>' +
      '<line x1="56" y1="68" x2="82" y2="90" stroke="#D9622F" stroke-width="2"/>' +
      '<polygon points="86,93 77,92 81,84" fill="#D9622F"/>' +
      '<ellipse cx="112" cy="108" rx="46" ry="24" transform="rotate(-24 112 108)" fill="#DFF0D8" stroke="#4C8A62" stroke-width="2.5"/>' +
      '<line x1="74" y1="125" x2="150" y2="91" stroke="#4C8A62" stroke-width="1.8"/>' +
      '<line x1="98" y1="116" x2="104" y2="100" stroke="#4C8A62" stroke-width="1.3"/>' +
      '<line x1="122" y1="106" x2="132" y2="114" stroke="#4C8A62" stroke-width="1.3"/>' +
      '<circle cx="36" cy="158" r="7" fill="#BFDDF2" stroke="#3F7391" stroke-width="1.8"/>' +
      '<text x="50" y="163" font-size="11.5" font-weight="700" fill="#3F7391">물</text>' +
      '<line x1="46" y1="147" x2="70" y2="128" stroke="#3F7391" stroke-width="2"/>' +
      '<polygon points="73,125 64,128 68,136" fill="#3F7391"/>' +
      '<text x="112" y="188" font-size="11.5" font-weight="700" fill="#4E565A" text-anchor="middle">이산화 탄소</text>' +
      '<line x1="112" y1="172" x2="112" y2="141" stroke="#4E565A" stroke-width="2"/>' +
      '<polygon points="112,136 107,146 117,146" fill="#4E565A"/>' +
      '<line x1="160" y1="104" x2="192" y2="104" stroke="#4C8A62" stroke-width="2.5"/>' +
      '<polygon points="198,104 188,99 188,109" fill="#4C8A62"/>' +
      '<text x="273" y="70" font-size="11" font-weight="700" fill="#3F7391" text-anchor="middle">만들어져요</text>' +
      '<rect x="200" y="78" width="146" height="58" rx="12" fill="#E7F0F5" stroke="#3F7391" stroke-width="1.8"/>' +
      '<text x="273" y="112" font-size="12" font-weight="700" fill="#2F5A73" text-anchor="middle">양분(녹말) + 산소</text>' +
      '<text x="273" y="158" font-size="11" fill="#6E7C85" text-anchor="middle">빛이 있을 때만 해요</text>' +
      '</svg>'
  }];

  DIAGRAMS['62-science-1'] = [{
    id: 'season-sun-shadow',
    title: '계절에 따른 태양 고도와 그림자',
    caption: '태양 고도가 높을수록 그림자가 짧고, 낮을수록 길어요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 205" role="img" aria-label="계절별 태양 고도와 그림자 길이: 여름은 고도가 높고 그림자가 짧고 겨울은 고도가 낮고 그림자가 길다">' +
      '<rect x="0" y="0" width="360" height="205" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="18" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">계절에 따른 태양 고도와 그림자</text>' +
      '<line x1="12" y1="138" x2="108" y2="138" stroke="#8A9195" stroke-width="1.5"/>' +
      '<line x1="132" y1="138" x2="228" y2="138" stroke="#8A9195" stroke-width="1.5"/>' +
      '<line x1="252" y1="138" x2="348" y2="138" stroke="#8A9195" stroke-width="1.5"/>' +
      '<line x1="60" y1="48" x2="38" y2="105" stroke="#D9622F" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.55"/>' +
      '<line x1="180" y1="76" x2="158" y2="105" stroke="#D9622F" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.55"/>' +
      '<line x1="300" y1="104" x2="285" y2="108" stroke="#D9622F" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.55"/>' +
      '<circle cx="60" cy="38" r="10" fill="#FFE29A" stroke="#D9622F" stroke-width="2"/>' +
      '<circle cx="180" cy="66" r="10" fill="#FFE29A" stroke="#D9622F" stroke-width="2"/>' +
      '<circle cx="300" cy="94" r="10" fill="#FFE29A" stroke="#D9622F" stroke-width="2"/>' +
      '<line x1="38" y1="138" x2="38" y2="105" stroke="#4E565A" stroke-width="3" stroke-linecap="round"/>' +
      '<line x1="158" y1="138" x2="158" y2="105" stroke="#4E565A" stroke-width="3" stroke-linecap="round"/>' +
      '<line x1="278" y1="138" x2="278" y2="105" stroke="#4E565A" stroke-width="3" stroke-linecap="round"/>' +
      '<line x1="38" y1="138" x2="70" y2="138" stroke="#4E565A" stroke-width="5" opacity="0.4" stroke-linecap="round"/>' +
      '<line x1="158" y1="138" x2="205" y2="138" stroke="#4E565A" stroke-width="5" opacity="0.4" stroke-linecap="round"/>' +
      '<line x1="278" y1="138" x2="344" y2="138" stroke="#4E565A" stroke-width="5" opacity="0.4" stroke-linecap="round"/>' +
      '<text x="60" y="158" font-size="12" font-weight="700" fill="#2E3436" text-anchor="middle">여름</text>' +
      '<text x="180" y="158" font-size="12" font-weight="700" fill="#2E3436" text-anchor="middle">봄·가을</text>' +
      '<text x="300" y="158" font-size="12" font-weight="700" fill="#2E3436" text-anchor="middle">겨울</text>' +
      '<text x="60" y="176" font-size="10.5" fill="#4E565A" text-anchor="middle">태양 고도 높음</text>' +
      '<text x="180" y="176" font-size="10.5" fill="#4E565A" text-anchor="middle">태양 고도 중간</text>' +
      '<text x="300" y="176" font-size="10.5" fill="#4E565A" text-anchor="middle">태양 고도 낮음</text>' +
      '<text x="60" y="192" font-size="10.5" font-weight="700" fill="#D9622F" text-anchor="middle">그림자 짧음</text>' +
      '<text x="180" y="192" font-size="10.5" font-weight="700" fill="#3F7391" text-anchor="middle">그림자 중간</text>' +
      '<text x="300" y="192" font-size="10.5" font-weight="700" fill="#3F7391" text-anchor="middle">그림자 긺</text>' +
      '</svg>'
  }];

  /* ── 중등 수학·과학 ─────────────────────── */

  DIAGRAMS['m22-math-2'] = [{
    id: 'pythagoras',
    title: '피타고라스 정리 a² + b² = c²',
    caption: '직각삼각형에서 두 직각변의 제곱의 합은 빗변의 제곱과 같아요. (3² + 4² = 5²)',
    svg: '<svg class="diag-svg" viewBox="0 0 360 260" role="img" aria-label="피타고라스 정리: 세 변 위의 정사각형 넓이의 합">' +
      '<rect x="0" y="0" width="360" height="260" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="22" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">피타고라스 정리: a² + b² = c²</text>' +
      '<polygon points="140,115 220,175 280,95 200,35" fill="#E7F2EA" stroke="#4C8A62" stroke-width="1.8"/>' +
      '<text x="210" y="104" font-size="12" font-weight="700" fill="#4C8A62" text-anchor="middle">c² = 25</text>' +
      '<rect x="80" y="115" width="60" height="60" fill="#FCEDE4" stroke="#D9622F" stroke-width="1.8"/>' +
      '<text x="110" y="148" font-size="12" font-weight="700" fill="#D9622F" text-anchor="middle">a² = 9</text>' +
      '<rect x="140" y="175" width="80" height="80" fill="#E7F0F5" stroke="#3F7391" stroke-width="1.8"/>' +
      '<text x="180" y="210" font-size="12" font-weight="700" fill="#3F7391" text-anchor="middle">b² = 16</text>' +
      '<polygon points="140,115 140,175 220,175" fill="#FFFDF8" stroke="#2E3436" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<polyline points="152,175 152,163 140,163" fill="none" stroke="#2E3436" stroke-width="1.5"/>' +
      '<text x="148" y="150" font-size="11.5" font-weight="700" fill="#2E3436">a=3</text>' +
      '<text x="176" y="168" font-size="11.5" font-weight="700" fill="#2E3436" text-anchor="middle">b=4</text>' +
      '<text x="186" y="134" font-size="11.5" font-weight="700" fill="#2E3436" text-anchor="middle">c=5</text>' +
      '<text x="180" y="252" font-size="11.5" font-weight="600" fill="#4E565A" text-anchor="middle">9 + 16 = 25</text>' +
      '</svg>'
  }];

  DIAGRAMS['m22-science-3'] = [{
    id: 'ohms-law-triangle',
    title: '옴의 법칙 V = I × R',
    caption: '전압(V) = 전류(I) × 저항(R). 구하려는 값을 손으로 가리면 식이 보여요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 190" role="img" aria-label="옴의 법칙 삼각형: V는 I 곱하기 R">' +
      '<rect x="0" y="0" width="360" height="190" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="20" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">옴의 법칙 — 전압·전류·저항의 관계</text>' +
      '<polygon points="180,34 96,156 264,156" fill="#E7F0F5" stroke="#3F7391" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<line x1="132" y1="105" x2="228" y2="105" stroke="#3F7391" stroke-width="2"/>' +
      '<text x="180" y="82" font-size="26" font-weight="800" fill="#2F5A73" text-anchor="middle">V</text>' +
      '<text x="180" y="99" font-size="10.5" fill="#2F5A73" text-anchor="middle">전압 (V)</text>' +
      '<text x="142" y="134" font-size="24" font-weight="800" fill="#D9622F" text-anchor="middle">I</text>' +
      '<text x="142" y="149" font-size="10" fill="#D9622F" text-anchor="middle">전류 (A)</text>' +
      '<text x="218" y="134" font-size="24" font-weight="800" fill="#4C8A62" text-anchor="middle">R</text>' +
      '<text x="218" y="149" font-size="10" fill="#4C8A62" text-anchor="middle">저항 (Ω)</text>' +
      '<text x="180" y="178" font-size="11.5" font-weight="600" fill="#4E565A" text-anchor="middle">V = I × R     I = V ÷ R     R = V ÷ I</text>' +
      '</svg>'
  }];

  DIAGRAMS['m21-math-3'] = [{
    id: 'linear-function-slope',
    title: '일차함수 y = 2x + 1의 기울기',
    caption: '기울기 = (y의 값의 증가량) ÷ (x의 값의 증가량). 여기서는 2 ÷ 1 = 2예요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 210" role="img" aria-label="일차함수 y=2x+1 그래프와 기울기 2">' +
      '<rect x="0" y="0" width="360" height="210" rx="14" fill="#FFFDF8"/>' +
      '<line x1="72" y1="160" x2="340" y2="160" stroke="#8A9195" stroke-width="1.5"/>' +
      '<polygon points="340,160 331,156 331,164" fill="#8A9195"/>' +
      '<line x1="100" y1="192" x2="100" y2="34" stroke="#8A9195" stroke-width="1.5"/>' +
      '<polygon points="100,34 96,43 104,43" fill="#8A9195"/>' +
      '<text x="334" y="176" font-size="11" fill="#6E7C85" text-anchor="middle">x</text>' +
      '<text x="88" y="44" font-size="11" fill="#6E7C85" text-anchor="middle">y</text>' +
      '<text x="110" y="176" font-size="11" fill="#6E7C85" text-anchor="middle">O</text>' +
      '<line x1="80" y1="180" x2="150" y2="40" stroke="#D9622F" stroke-width="2.8" stroke-linecap="round"/>' +
      '<polyline points="120,100 140,100 140,60" fill="none" stroke="#3F7391" stroke-width="2" stroke-dasharray="5 4"/>' +
      '<circle cx="100" cy="140" r="3.5" fill="#D9622F"/>' +
      '<text x="130" y="114" font-size="11" font-weight="700" fill="#3F7391" text-anchor="middle">Δx = 1</text>' +
      '<text x="147" y="84" font-size="11" font-weight="700" fill="#3F7391">Δy = 2</text>' +
      '<text x="195" y="60" font-size="14" font-weight="800" fill="#D9622F">y = 2x + 1</text>' +
      '<text x="195" y="88" font-size="12.5" font-weight="700" fill="#2E3436">기울기 = 2 (양수)</text>' +
      '<text x="195" y="110" font-size="11.5" fill="#4E565A">→ 오른쪽 위로 향해요</text>' +
      '<text x="195" y="134" font-size="12" fill="#4E565A">y절편 1 (x = 0일 때)</text>' +
      '<text x="195" y="154" font-size="12" fill="#4E565A">x절편 -1/2 (y = 0일 때)</text>' +
      '</svg>'
  }];

  DIAGRAMS['m12-science-1'] = [{
    id: 'force-equilibrium',
    title: '힘의 평형 — 알짜힘 = 0',
    caption: '한 물체에 작용하는 두 힘이 크기가 같고 방향이 반대이며 한 직선 위에 있으면 평형이에요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 190" role="img" aria-label="힘의 평형: 왼쪽 10뉴턴 오른쪽 10뉴턴">' +
      '<rect x="0" y="0" width="360" height="190" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="22" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">힘의 평형 — 두 힘의 크기가 같고 방향이 반대</text>' +
      '<rect x="140" y="70" width="80" height="55" rx="6" fill="#E7F0F5" stroke="#3F7391" stroke-width="2.5"/>' +
      '<text x="180" y="102" font-size="12" font-weight="700" fill="#2F5A73" text-anchor="middle">물체</text>' +
      '<line x1="140" y1="97" x2="68" y2="97" stroke="#D9622F" stroke-width="3"/>' +
      '<polygon points="62,97 74,91 74,103" fill="#D9622F"/>' +
      '<text x="102" y="85" font-size="12" font-weight="700" fill="#D9622F" text-anchor="middle">10 N</text>' +
      '<line x1="220" y1="97" x2="292" y2="97" stroke="#3F7391" stroke-width="3"/>' +
      '<polygon points="298,97 286,91 286,103" fill="#3F7391"/>' +
      '<text x="258" y="85" font-size="12" font-weight="700" fill="#3F7391" text-anchor="middle">10 N</text>' +
      '<text x="180" y="152" font-size="13" font-weight="800" fill="#2E3436" text-anchor="middle">알짜힘 = 0</text>' +
      '<text x="180" y="174" font-size="11.5" fill="#4E565A" text-anchor="middle">멈춰 있거나 같은 빠르기로 움직여요</text>' +
      '</svg>'
  }];

  /* ── 중3-2 수학: 원의 성질 (핵심 도형) ──── */

  DIAGRAMS['m32-math-2'] = [{
    id: 'inscribed-central-angle',
    title: '원주각 = 중심각 ÷ 2',
    caption: '같은 호 AB를 보는 원주각 ∠APB는 중심각 ∠AOB의 절반이에요. 100° ÷ 2 = 50°.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 230" role="img" aria-label="원주각은 중심각의 절반: 중심각 100도, 원주각 50도">' +
      '<rect x="0" y="0" width="360" height="230" rx="14" fill="#FFFDF8"/>' +
      '<circle cx="120" cy="115" r="72" fill="#FBFDFE" stroke="#3F7391" stroke-width="2"/>' +
      '<path d="M64.8 68.7 A72 72 0 0 1 175.2 68.7" fill="none" stroke="#D9622F" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="120" y1="115" x2="64.8" y2="68.7" stroke="#3F7391" stroke-width="1.8"/>' +
      '<line x1="120" y1="115" x2="175.2" y2="68.7" stroke="#3F7391" stroke-width="1.8"/>' +
      '<path d="M94 93.1 A34 34 0 0 1 146 93.1" fill="none" stroke="#D9622F" stroke-width="2"/>' +
      '<text x="120" y="105" font-size="11.5" font-weight="700" fill="#D9622F" text-anchor="middle">100°</text>' +
      '<circle cx="120" cy="115" r="3" fill="#3F7391"/>' +
      '<text x="108" y="128" font-size="12" font-weight="700" fill="#3F7391" text-anchor="middle">O</text>' +
      '<line x1="120" y1="187" x2="64.8" y2="68.7" stroke="#4C8A62" stroke-width="2.2"/>' +
      '<line x1="120" y1="187" x2="175.2" y2="68.7" stroke="#4C8A62" stroke-width="2.2"/>' +
      '<path d="M109 163.4 A26 26 0 0 1 131 163.4" fill="none" stroke="#4C8A62" stroke-width="2"/>' +
      '<text x="120" y="154" font-size="13" font-weight="700" fill="#4C8A62" text-anchor="middle">50°</text>' +
      '<circle cx="120" cy="187" r="3" fill="#4C8A62"/>' +
      '<text x="120" y="206" font-size="12.5" font-weight="700" fill="#4C8A62" text-anchor="middle">P</text>' +
      '<text x="50" y="62" font-size="12.5" font-weight="700" fill="#3F7391" text-anchor="middle">A</text>' +
      '<text x="190" y="62" font-size="12.5" font-weight="700" fill="#3F7391" text-anchor="middle">B</text>' +
      '<text x="120" y="34" font-size="11" font-weight="700" fill="#D9622F" text-anchor="middle">호 AB</text>' +
      '<rect x="204" y="62" width="152" height="114" rx="12" fill="#FFF6EE" stroke="#F0D8C4"/>' +
      '<text x="280" y="86" font-size="12" font-weight="800" fill="#2E3436" text-anchor="middle">원주각 = 중심각 ÷ 2</text>' +
      '<text x="280" y="112" font-size="12" fill="#4E565A" text-anchor="middle">∠APB = ½ ∠AOB</text>' +
      '<text x="280" y="138" font-size="12.5" font-weight="800" fill="#D9622F" text-anchor="middle">= 100° ÷ 2 = 50°</text>' +
      '<text x="280" y="162" font-size="10.5" fill="#6E7C85" text-anchor="middle">같은 호 AB에 대한 각</text>' +
      '</svg>'
  }, {
    id: 'semicircle-inscribed-angle',
    title: '반원(180°)에 대한 원주각 = 90°',
    caption: '지름 AB를 보는 원주각 ∠APB는 반원의 절반인 90°예요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 220" role="img" aria-label="반원 180도에 대한 원주각은 90도">' +
      '<rect x="0" y="0" width="360" height="220" rx="14" fill="#FFFDF8"/>' +
      '<circle cx="120" cy="108" r="70" fill="#FBFDFE" stroke="#3F7391" stroke-width="2"/>' +
      '<path d="M50 108 A70 70 0 0 1 190 108" fill="none" stroke="#D9622F" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="50" y1="108" x2="190" y2="108" stroke="#3F7391" stroke-width="2.2"/>' +
      '<line x1="120" y1="38" x2="50" y2="108" stroke="#4C8A62" stroke-width="2.2"/>' +
      '<line x1="120" y1="38" x2="190" y2="108" stroke="#4C8A62" stroke-width="2.2"/>' +
      '<polyline points="111.5,46.5 120,55 128.5,46.5" fill="none" stroke="#4C8A62" stroke-width="2"/>' +
      '<text x="120" y="80" font-size="13.5" font-weight="700" fill="#4C8A62" text-anchor="middle">90°</text>' +
      '<circle cx="120" cy="108" r="3" fill="#3F7391"/>' +
      '<text x="108" y="122" font-size="12" font-weight="700" fill="#3F7391" text-anchor="middle">O</text>' +
      '<text x="38" y="113" font-size="12.5" font-weight="700" fill="#3F7391" text-anchor="middle">A</text>' +
      '<text x="201" y="113" font-size="12.5" font-weight="700" fill="#3F7391" text-anchor="middle">B</text>' +
      '<text x="120" y="24" font-size="12.5" font-weight="700" fill="#4C8A62" text-anchor="middle">P</text>' +
      '<text x="120" y="195" font-size="11.5" fill="#6E7C85" text-anchor="middle">지름 AB가 만드는 반원 = 180°</text>' +
      '<rect x="214" y="66" width="142" height="104" rx="12" fill="#FFF6EE" stroke="#F0D8C4"/>' +
      '<text x="285" y="90" font-size="12" font-weight="800" fill="#2E3436" text-anchor="middle">반원 = 180°</text>' +
      '<text x="285" y="116" font-size="12" fill="#4E565A" text-anchor="middle">원주각 = 180° ÷ 2</text>' +
      '<text x="285" y="142" font-size="13.5" font-weight="800" fill="#D9622F" text-anchor="middle">= 90°</text>' +
      '<text x="285" y="162" font-size="10.5" fill="#6E7C85" text-anchor="middle">지름을 보면 직각!</text>' +
      '</svg>'
  }];

  DIAGRAMS['m32-math-1'] = [{
    id: 'trig-ratios',
    title: '삼각비 — sin A, cos A, tan A',
    caption: '직각삼각형에서 각 A에 대한 대변·이웃변·빗변의 비예요.',
    svg: '<svg class="diag-svg" viewBox="0 0 360 200" role="img" aria-label="직각삼각형의 삼각비: sin, cos, tan">' +
      '<rect x="0" y="0" width="360" height="200" rx="14" fill="#FFFDF8"/>' +
      '<text x="180" y="20" font-size="12.5" font-weight="700" fill="#2E3436" text-anchor="middle">삼각비 — 직각삼각형의 변의 비</text>' +
      '<polygon points="60,160 130,160 130,70" fill="#E7F0F5" stroke="#3F7391" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polyline points="118,160 118,148 130,148" fill="none" stroke="#3F7391" stroke-width="1.8"/>' +
      '<path d="M80 160 A20 20 0 0 0 72.3 144.2" fill="none" stroke="#D9622F" stroke-width="2"/>' +
      '<text x="48" y="170" font-size="12" font-weight="700" fill="#2E3436" text-anchor="middle">A</text>' +
      '<text x="130" y="178" font-size="12" font-weight="700" fill="#2E3436" text-anchor="middle">B</text>' +
      '<text x="138" y="66" font-size="12" font-weight="700" fill="#2E3436">C</text>' +
      '<text x="84" y="120" font-size="12" font-weight="700" fill="#4C8A62" text-anchor="end">빗변</text>' +
      '<text x="138" y="118" font-size="12" font-weight="700" fill="#D9622F">대변</text>' +
      '<text x="95" y="176" font-size="12" font-weight="700" fill="#3F7391" text-anchor="middle">이웃변</text>' +
      '<text x="185" y="62" font-size="12.5" font-weight="700" fill="#2E3436">sin A = 대변 ÷ 빗변</text>' +
      '<text x="185" y="90" font-size="12.5" font-weight="700" fill="#2E3436">cos A = 이웃변 ÷ 빗변</text>' +
      '<text x="185" y="118" font-size="12.5" font-weight="700" fill="#2E3436">tan A = 대변 ÷ 이웃변</text>' +
      '<text x="185" y="150" font-size="11.5" fill="#6E7C85">예: sin A = BC ÷ AC</text>' +
      '</svg>'
  }];

  window.DIAGRAMS = DIAGRAMS;
})();
