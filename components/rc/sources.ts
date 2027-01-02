/**
 * 주제 페이지 공통 — 출처 · 근거 수준.
 *  - 숫자 출처: data/references.ts 의 문헌 번호
 *  - 문자 출처: 문헌 목록 밖의 정책 · 기업 · 바탕 보고서 자료 (아래 extraSources)
 */
export type Level = "paper" | "policy" | "company" | "judgement";
export type Extra = "P1" | "P2" | "P3" | "P4" | "P5" | "P6" | "P7" | "P8" | "P9" | "P10" | "P11" | "P12" | "P13" | "P14" | "P15" | "P16" | "P17" | "P18" | "C1" | "C2" | "R" | "D1" | "D2" | "D3" | "D4" | "D5" | "D6" | "D7" | "D8" | "D9" | "D10" | "D11" | "D12" | "D13" | "D14" | "D15" | "D16" | "S1" | "S2" | "S3" | "S4" | "S5" | "S6";
export type Src = number | Extra;

export const levelLabel: Record<Level, string> = {
  paper: "학술 문헌",
  policy: "정책 · 규정",
  company: "기업 발표",
  judgement: "조사자 판단",
};

export const depthLegend: { level: Level; what: string }[] = [
  { level: "paper", what: "동료심사를 거친 논문" },
  { level: "policy", what: "법령 · 공공기관 발표" },
  { level: "company", what: "기업 자체 발표 (외부 검증 전)" },
  { level: "judgement", what: "이 사이트의 정리 · 판단" },
];

export const extraSources: Record<Extra, { title: string; note: string; label: string }> = {
  P1: { title: "EU 배터리 규정 (Regulation (EU) 2023/1542) — KOTRA 해설자료 및 언론 보도", note: "정책 자료 · 학술 문헌과 검증 수준이 다름", label: "정책" },
  P2: { title: "국토교통부 보도자료 「전기차 배터리 안전성, 정부가 직접 인증한다」(2025.2.17) — 개정 자동차관리법 시행(배터리 안전성 인증제 · 이력관리제)", note: "정책 자료 · 제도는 개정될 수 있음", label: "국토부" },
  P3: { title: "「사용후 배터리의 관리 및 산업육성에 관한 법률」(법률 제21683호, 2026.5.26 공포 · 2027.5.27 시행) 제14~16조(성능평가 · 이력관리) · 제21~23조(재생원료 생산 인증 · 사용 여부와 함유율 인증 · 함유율 목표) — 국가법령정보센터, 법률신문 해설", note: "법령 · 시행 전이며 하위 법령에서 세부 기준이 정해짐", label: "법률" },
  P4: { title: "관계부처 합동 「사용후 배터리 산업 육성을 위한 법·제도·인프라 구축방안」(2023.12.13 비상경제장관회의) — 기획재정부 발표 및 언론 보도", note: "정부 방안 · 시행 여부와 세부 기준은 하위 법령에서 확인 필요", label: "정부 방안" },
  P5: { title: "UN 위험물 도로 운송 협정(ADR) 특수 조항 376 — 손상 · 결함 리튬 배터리 (UNECE)", note: "국제 규정 · 판본마다 조문이 개정됨", label: "ADR" },
  P6: { title: "환경부 「폐기물관리법 시행규칙」 일부 개정 (2024.12.28 시행) — 언론 보도(뉴시스 2024.12.26)", note: "정책 자료 · 제도는 개정될 수 있음", label: "환경부" },
  P7: { title: "EU 배터리 규정 원문 (Regulation (EU) 2023/1542) 제7조와 부속서 II(탄소발자국) · 제8조(재생원료) · 제77조(배터리 여권) · 부속서 XIII(여권에 담을 정보) — EUR-Lex 및 조문 정리본", note: "규정 원문 · 위임 법령으로 세부 기준이 정해짐", label: "EU 규정" },
  P8: { title: "산업부 · 기후부 보도자료 「산업부와 기후부, 칸막이 허물고 사용후배터리 산업 육성에 박차」(2026.8.7)", note: "정부 발표 · 계획 단계", label: "정부" },
  P9: { title: "EU 공동연구센터(JRC) 「배터리 재생원료 산정 · 검증 통일 규칙 연구」(Pierri 외, 2026.7, EUR 40745, doi:10.2760/8978707) · 집행위원회 위임규정 초안 「코발트 · 니켈 · 리튬 · 납 재생원료 산정 · 검증 방법」(Ares(2026)7823470, 2026.8 의견수렴) · 유럽 배터리 업계 단체(RECHARGE) 의견서(2026.9)", note: "EU 연구 보고서 · 초안(확정 전) · 업계 의견", label: "EU 초안" },
  P10: { title: "환경부 · 기후에너지환경부 보도자료 — 「전기차 폐배터리 재생원료 인증 시범사업 추진」(2024.3.26), 「사용후 배터리, 국가 핵심 자원으로 키운다」(2025.5.14), 「폐배터리 속 유가금속 가치 공인한다… 배터리 재생원료 인증제 시범사업 착수」(2026.6.25)", note: "정부 발표 · 시범사업 기준(세부 운영지침은 2027년 초 고시 예정)", label: "기후부" },
  P11: { title: "ISO 14040:2006 · ISO 14044:2006 — 전과정평가의 원칙 · 틀과 요구사항 · 지침 (국제표준화기구)", note: "국제 표준 · 방법의 틀", label: "ISO" },
  P12: { title: "EU 집행위원회 'Have your say' — 「전기차 배터리 탄소발자국 계산 · 검증법」 위임규정 추진 페이지(13877; 초안 의견수렴 2024.4.30~5.28, 2026년 11월 확인 시 '채택 예정' 단계)", note: "EU 추진 현황 · 확정 전", label: "EU 초안" },
  P13: { title: "Battery Pass 컨소시엄 「Comparison of end-of-life allocation approaches」(2023) — thebatterypass.eu", note: "업계 · 연구기관 컨소시엄 권고 · 규정 아님", label: "컨소시엄" },
  P14: { title: "IEA 「Global Critical Minerals Outlook 2026」 요약(정제 1위국 점유율 · 2025년 수출 통제 · 재활용 설비 집중) · 「Global Critical Minerals Outlook 2025」 요약 · 핵심 광물 전망(채굴 집중 전망 · 재활용이 줄이는 신규 채굴) — 국제에너지기구, CC BY 4.0", note: "국제기구 보고서 · 시나리오 전망", label: "IEA" },
  P15: { title: "EU 핵심원자재법 원문 (Regulation (EU) 2024/1252) 제5조(2030 역내 채굴 10% · 가공 40% · 재활용 25% 기준)와 전문 (12)(한 제3국 의존 65% 이하) — EUR-Lex, 2024.5.23 발효", note: "규정 원문 · 기준(벤치마크)이며 의무 할당은 아님", label: "EU 원자재법" },
  P16: { title: "산업통상자원부 「핵심광물 확보전략」(2023.2.27; 33종 선정 · 10대 전략 핵심광물, 2030 특정국 의존도 80%대 → 50%대 · 재자원화 2%대 → 20%대 · 비축 54일 → 100일 — 에너지신문 보도) · 「핵심광물 재자원화 활성화 추진방향」(2025.3.25, 정책브리핑)", note: "정부 계획 · 목표치", label: "산업부" },
  P17: { title: "경향신문 「전기차 등 '사용 후 배터리' 국가 자원 관리…기업 투자 잰걸음」(2026.5.24) — 환경부 등 집계: 국내 사용후 배터리 배출 2023년 2,355개 → 2025년 8,321개, 2030년 10만 7,500개 전망", note: "언론 보도 · 정부 집계 인용", label: "보도" },
  P18: { title: "EU 배터리 규정 (Regulation (EU) 2023/1542) 부속서 XII 파트 B · C — 재활용 효율(리튬 배터리 2025년 말 65 % · 2030년 말 70 %)과 물질 회수 목표(코발트 · 구리 · 니켈 · 납 2027년 말 90 % · 2031년 말 95 %, 리튬 50 % · 80 %); 계산 · 검증 규칙 위임규정에 대한 EU 집행위원회 발표(2025.7.4)", note: "규정 · 공공기관 발표", label: "EU" },
  C1: { title: "국내 리사이클링 기업 공개 자료 — 공정 설명, 회수율 · CO₂ 절감 수치", note: "기업 자체 발표 기준", label: "기업" },
  C2: { title: "THOTH(토트) DisMantleBot — CES 2025 혁신상(Innovation Awards) 수상작 소개 페이지 (CES 주관사 CTA)", note: "기업 자체 발표 · 외부 검증 전", label: "기업" },
  D1: { title: "B. Saha, K. Goebel (2007). Battery Data Set — NASA Prognostics Data Repository, NASA Ames Research Center (셀 B0005 · B0006 · B0007 · B0018). 원본 .mat 그대로 담은 GitHub 사본(XiuzeZhou/RUL)에서 받아 처리. 시험 장치와 셀 설명은 data.nasa.gov의 Li-ion Battery Aging Datasets", note: "공개 데이터 · 미국 정부 공개 자료", label: "NASA" },
  D2: { title: "R.K. Iyer, J.C. Kelly (2023). Updates to Lithium-Ion Battery Material Composition for Vehicles. Argonne National Laboratory, GREET 기술 문서 — 표 5(전기 승용차 팩 Wh/kg) · 표 12(400마일 전기 승용차 팩 재료 무게 비율, BatPaC 5.1 계산값). greet.anl.gov/files/battery_updates", note: "미국 국립연구소 공개 자료 · 모델 계산값(실측 아님)", label: "아르곤" },
  D3: { title: "U.S. Geological Survey (2026). Mineral Commodity Summaries 2026 — 니켈 · 코발트 · 리튬 · 망간 · 구리 · 알루미늄 · 철강 스크랩 장의 Salient Statistics 가격 줄(2021–2025, 2025는 추정)과 코발트 장의 생산국 설명. 리튬 가격은 Benchmark Mineral Intelligence 인용. pubs.usgs.gov/periodicals/mcs2026", note: "미국 정부 공개 자료 · 연평균 시세", label: "USGS" },
  D4: { title: "The Royal Swedish Academy of Sciences (2019). Scientific Background on the Nobel Prize in Chemistry 2019: Lithium-Ion Batteries. kva.se/app/uploads/2019/10/scibackkeen19.pdf", note: "노벨위원회 해설 자료", label: "노벨 2019" },
  D5: { title: "MIT Electric Vehicle Team (2008). A Guide to Understanding Battery Specifications. web.mit.edu/evt/summary_battery_specifications.pdf", note: "대학 학생팀 해설 자료 · 용어 정의", label: "MIT EVT" },
  D6: { title: "Battery University. BU-409: Charging Lithium-ion. batteryuniversity.com/article/bu-409-charging-lithium-ion", note: "업계 해설 자료 · Cadex Electronics 운영", label: "BU-409" },
  D7: { title: "Battery University. BU-301a: Types of Battery Cells. batteryuniversity.com/article/types-of-battery-cells", note: "업계 해설 자료 · Cadex Electronics 운영", label: "BU-301a" },
  D8: { title: "Battery University. BU-302: Series and Parallel Battery Configurations. batteryuniversity.com/article/serial-and-parallel-battery-configurations", note: "업계 해설 자료 · Cadex Electronics 운영", label: "BU-302" },
  D9: { title: "E-One Moli Energy. Product Data Sheet, Model INR-18650-P28A. rosebatteries.com/hubfs/INR18650P28A-V2-80093.pdf", note: "제조사 사양서(판매처 게시본) · 곡선은 PDF의 좌표를 옮겨 다시 그림", label: "P28A 사양서" },
  D10: { title: "Battery University. BU-502: Discharging at High and Low Temperatures. batteryuniversity.com/article/bu-502-discharging-at-high-and-low-temperatures", note: "업계 해설 자료 · Cadex Electronics 운영", label: "BU-502" },
  D11: { title: "Battery University. BU-410: Charging at High and Low Temperatures. batteryuniversity.com/article/bu-410-charging-at-high-and-low-temperatures", note: "업계 해설 자료 · Cadex Electronics 운영", label: "BU-410" },
  D12: { title: "OpenStax. College Physics for AP Courses 2e, 20.1 Current · 21.2 Electromotive Force: Terminal Voltage. openstax.org/books/college-physics-ap-courses-2e", note: "공개 대학 교재", label: "OpenStax" },
  D13: { title: "Apple. Why Lithium-ion? apple.com/batteries/why-lithium-ion", note: "제조사 안내 · 충전 사이클 세는 법", label: "Apple" },
  D14: { title: "BloombergNEF (2025. 12. 9.). Lithium-Ion Battery Pack Prices Fall to $108 Per Kilowatt-Hour, Despite Rising Metal Prices · (2026. 12. 1.). Battery Pack Prices Rise 5% to $117 per Kilowatt-Hour. about.bnef.com", note: "시장조사 기관의 해마다 하는 배터리 가격 조사 보도자료 · IEA도 이 조사를 씀", label: "BNEF" },
  D15: { title: "International Energy Agency (2026). Global EV Outlook 2026 — Electric vehicle batteries. iea.org/reports/global-ev-outlook-2026/electric-vehicle-batteries", note: "국제에너지기구 보고서", label: "IEA 2026" },
  D16: { title: "International Energy Agency (2024). Batteries and Secure Energy Transitions — Executive summary. iea.org/reports/batteries-and-secure-energy-transitions/executive-summary", note: "국제에너지기구 보고서", label: "IEA 2024" },
  S1: { title: "「연구실 내 배터리 취급·관리 매뉴얼」. 서울대학교 게시본(fam.snu.ac.kr, 2024. 11.)", note: "연구실 안전 매뉴얼 · 문서에 발행 기관 표기가 없으나 과학기술정보통신부 사고 보고 절차를 담고 있음", label: "연구실 매뉴얼" },
  S2: { title: "소방청 (2024. 7. 23.). 스마트폰, 블루투스 헤드셋 등에 쓰이는 ‘리튬이온배터리’, 화재예방 이렇게 하세요! 대한민국 정책브리핑. korea.kr/news/policyNewsView.do?newsId=148931754", note: "정부 안내", label: "소방청" },
  S3: { title: "OSHA (2025. 1.). Lithium-ion Battery Safety. Fact Sheet FS-4480. osha.gov/sites/default/files/publications/OSHA4480.pdf", note: "미국 직업안전보건청 안내", label: "OSHA 2025" },
  S4: { title: "OSHA (2019. 6. 20.). Preventing Fire and/or Explosion Injury from Small and Wearable Lithium Battery Powered Devices. SHIB 06-20-2019", note: "미국 직업안전보건청 안전 정보", label: "OSHA 2019" },
  S5: { title: "뉴시스 (2025. 9. 2.). 충격의 배터리 화재 실험…1분만에 온도 300도·40초만에 가시거리 0. newsis.com/view/NISX20250902_0003312266", note: "국립소방연구원 공개 실험 보도", label: "소방연 2025" },
  S6: { title: "소방청 (2026. 11. 11.). “사용이 끝난 배터리, 남아 있는 에너지에 주의해야” — 국립소방연구원 폐리튬이온배터리 열폭주 실험. korea.kr/briefing/pressReleaseView.do?newsId=156788658", note: "정부 보도자료 · 국립소방연구원 실험", label: "소방연 2026" },
  R: { title: "폐배터리 리사이클링 기술 분석 보고서 (2026.9) — 본 사이트의 바탕 보고서", note: "조사자 정리 · 판단", label: "보고서" },
};

/** 여러 목록에서 인용된 출처를 모아 학술 문헌(번호순)과 그 밖의 자료로 나눈다 */
export function collectCited(...lists: Src[][]) {
  const all = Array.from(new Set<Src>(lists.flat()));
  const papers = (all.filter((s) => typeof s === "number") as number[]).sort((a, b) => a - b);
  const other = all.filter((s) => typeof s !== "number") as Extra[];
  return { papers, other };
}
