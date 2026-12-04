import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { CARDS, ENVS, PARTS } from "@/components/lab/sim/catalog";
import { readFileSync } from "node:fs";
import path from "node:path";
import { buildRun, parseCsv, reach } from "@/components/lab/control/engine";
import Ticker from "@/components/Ticker";
import Mark from "@/components/Mark";
import TitleBlock from "@/components/TitleBlock";
import { PRESETS } from "@/components/lab/control/presets";
import { comm } from "@/data/lab/essData";
import { CELLS, holdOut } from "@/components/lab/soh/data";
import { CHEMS, T12_ROWS, elementsG, recoveredG, sumG } from "@/components/lab/value/data";
import "./lab.css";

const run = buildRun(parseCsv(readFileSync(path.join(process.cwd(), "public/lab/comm_run1.csv"), "utf8")));
const tripStep = reach(run).find((r) => r.lv === 3);
const trip = tripStep ? Math.round(tripStep.ev.es - tripStep.from.es) : 0;
const gap = run.gap ? Math.round(run.gap.to - run.gap.from) : 0;

/* LAB 02가 LAB 01 통신 기록에서 뽑아 쓰는 왕복 지연 수 (sim engine.ts의 RTT와 같은 기준) */
const rttN = comm.filter((r) => r[1] <= 2 && r[4] > 0).length;

/* LAB 04: 처음 보는 셀에 임피던스 직선을 대었을 때 평균 오차의 범위 */
const rm = CELLS.map((c) => holdOut(c.id).rmse);
const sohDis = CELLS.reduce((a, c) => a + c.cap.length, 0);
const sohImp = CELLS.reduce((a, c) => a + c.imp.length, 0);

/* 실험 흐름: 실측은 2026-11-14 하루, LAB 02 · 03은 사이트에 올린 날. LAB 04는 앞 실험과 이어지지 않는 다른 갈래(공개 데이터) */
const LABS = [
  {
    no: "LAB 01",
    when: "11월 14일",
    kind: "실측",
    steps: ["준비", "점검1", "정리", "점검2", "측정", "판정", "통신"],
    takes: [
      { from: "원자료", what: "CSV 7개 · 장치 사진 · 영상" },
      { from: "결과", what: "열 상승 · 판정 · 통신 기록" },
    ],
    href: "/lab/ess-monitoring",
    img: { src: "/lab/ess-run-poster.webp", w: 720, h: 1280, pos: "center 38%" },
    mark: "measured" as const,
    tag: "실측 · 2026년 11월 14일",
    title: "ESS 상태진단 실험",
    desc: "저항을 데워 셀 과열을 흉내 내고, ESP32가 이를 감지 · 예측해 경보하고 스스로 전원을 끊는지 재 봤습니다.",
    nums: [
      { k: "첫 경보", v: "11초" },
      { k: "자동 차단", v: "65초" },
      { k: "패킷 전달", v: "616/616" },
    ],
    go: "기록 보기",
  },
  {
    no: "LAB 02",
    when: "11월 16~20일",
    kind: "공개",
    steps: ["실측 부품", "키트 부품", "종합 시험", "현장 환경"],
    takes: [
      { from: "LAB 01", what: "발열 3회로 맞춘 열 모형" },
      { from: "LAB 01", what: `왕복 지연 ${rttN}개` },
    ],
    href: "/lab/virtual-esp32",
    img: { src: "/lab/sim-still.webp", dark: "/lab/sim-still-dark.webp", w: 1600, h: 1000, pos: "center 45%" },
    mark: "sim" as const,
    tag: "모의 · LAB 01 실측으로 맞춤",
    title: "가상 ESP32 실험대",
    desc: "LAB 01 실측으로 맞춘 가상 장치예요. 부품을 빼고, 핀을 바꾸고, 방을 데우고, 센서를 고장 내 보며 판정을 직접 돌려 볼 수 있어요.",
    nums: [
      { k: "부품", v: `${PARTS.length}종` },
      { k: "환경", v: `${ENVS.length}가지` },
      { k: "규칙 카드", v: `${CARDS.length}장` },
    ],
    go: "실험대 열기",
  },
  {
    no: "LAB 03",
    when: "11월 28일",
    kind: "공개",
    steps: ["실측 재생", "모의 재생", "계통도 · 경보"],
    takes: [
      { from: "LAB 01", what: `통신 기록 ${run.total}개 그대로` },
      { from: "LAB 02", what: `모의 시나리오 ${PRESETS.length}가지` },
    ],
    href: "/lab/control-room",
    img: { src: "/lab/control-still.webp", dark: "/lab/control-still-dark.webp", w: 1160, h: 510, pos: "left top" },
    mark: "measured" as const,
    tag: "실측 기록 재생 · 모의도 가능",
    title: "관제실",
    desc: "LAB 01 통신 실험 기록을 PC가 받은 순서 그대로 다시 틀어요. 장치가 판정 · 차단하는 모습과 Wi-Fi가 끊겼다 밀린 기록이 한꺼번에 들어오는 장면을 관제 화면으로 봐요.",
    nums: [
      { k: "받은 기록", v: `${run.total}개` },
      { k: "위험 · 차단", v: `+${trip}초` },
      { k: "Wi-Fi 끊김", v: `${gap}초` },
    ],
    go: "관제실 열기",
  },
  {
    no: "LAB 04",
    when: "12월 1일",
    kind: "공개",
    solo: true,
    steps: ["셀 비교", "노화 원리", "용량 추이", "빠른 진단", "수명 예측", "분류소"],
    takes: [
      { from: "NASA", what: `방전 ${sohDis}회 · 임피던스 ${sohImp}회` },
      { from: "05", what: "등급 기준 80 · 60 %" },
    ],
    href: "/lab/remaining-life",
    img: { src: "/lab/soh-still.webp", dark: "/lab/soh-still-dark.webp", w: 1200, h: 640, pos: "center 40%" },
    mark: "public" as const,
    tag: "공개 데이터 · NASA 셀 4개",
    title: "잔존수명 진단실",
    desc: "NASA가 공개한 18650 셀 4개의 수명 시험 기록으로 용량이 줄어드는 길, 임피던스로 하는 빠른 진단, 남은 수명 예측을 다시 계산해 봐요. 은퇴한 셀을 재제조 · 재사용 · 재활용 중 어디로 보낼지 가르는 근거가 얼마나 단단한지 봐요.",
    nums: [
      { k: "셀", v: `${CELLS.length}개` },
      { k: "방전 기록", v: `${sohDis}회` },
      { k: "빠른 진단 오차", v: `±${Math.round(Math.min(...rm))}~${Math.round(Math.max(...rm))} %p` },
    ],
    go: "진단실 열기",
  },
  {
    no: "LAB 05",
    when: "12월 3일",
    kind: "공개",
    solo: true,
    steps: ["시료", "팩 성분", "원소", "회수"],
    takes: [
      { from: "아르곤", what: `셀 ${CHEMS.length}종 · 재료 ${T12_ROWS.length}가지` },
      { from: "EU", what: "회수 목표 2027 · 2031" },
    ],
    href: "/lab/recovery-value",
    img: { src: "/lab/value-still.webp", dark: "/lab/value-still-dark.webp", w: 1200, h: 641, pos: "center" },
    mark: "public" as const,
    tag: "공개 데이터 · 팩 구성 재계산",
    title: "회수 가치 계산실",
    desc: "LAB 04에서 재활용으로 보낸 셀의 다음 칸이에요. 미국 아르곤 국립연구소가 공개한 전기차 팩 구성과 양극재 화학식으로 팩 1 kg 속 니켈 · 코발트 · 리튬을 다시 계산하고, 건식제련과 EU 회수 목표가 그중 얼마를 되찾게 하는지 대 봐요.",
    nums: [
      { k: "셀 종류", v: `${CHEMS.length}가지` },
      { k: "NMC811 니켈", v: `${Math.round(elementsG("NMC811").Ni)} g/kg` },
      { k: "EU 2031 회수", v: `${Math.round((sumG(recoveredG("NMC811", "eu2031")) / sumG(elementsG("NMC811"))) * 100)} %` },
    ],
    go: "계산실 열기",
  },
];

export const metadata: Metadata = {
  title: "실험실",
  description: "조사한 기술을 작은 장치로 직접 재 본 실측 기록과 모의실험을 모았습니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "RE:CELL 14",
    title: "실험실 | RE:CELL 14",
    description: "조사한 기술을 작은 장치로 직접 재 본 실측 기록과 모의실험을 모았습니다.",
  },
  twitter: { card: "summary_large_image" },
};

export default function LabHub() {
  return (
    <div className="rc lab">
      <main id="main">
        <header className="rc-head">
          <div className="rc-wrap">
            <nav className="rc-crumb" aria-label="현재 위치">
              <ol>
                <li>
                  <Link href="/">홈</Link>
                </li>
                <li aria-current="page">실험실</li>
              </ol>
            </nav>
            <div className="rc-hero">
              <div className="rc-title">
                <p className="rc-meta">
                  <span className="rc-chip">
                    <b>LAB</b> 직접 재 본 기록
                  </span>
                </p>
                <h1>실험실</h1>
                <p className="rc-tag">읽은 것을 손으로 확인하는 곳</p>
              </div>
              <div className="rc-hero-side">
                <p className="rc-lead">
                  문헌으로 조사한 기술 가운데 작은 장치로 확인할 수 있는 것을 골라 직접 실험했습니다. 실측 기록은 원자료와 함께 올리고, 조건이 어긋난 회차와 한계도 그대로 적습니다.
                </p>
                <TitleBlock
                  no="LAB"
                  rows={[
                    { k: "실험", v: `${LABS.length}개` },
                    { k: "실측일", v: <Mark kind="measured">2026-11-14</Mark> },
                    { k: "원자료", v: "CSV 7개" },
                  ]}
                />
              </div>
            </div>
          </div>
        </header>

        <div className="rc-wrap lab-hub">
          <h2 className="sr-only">실험 흐름</h2>
          <p className="lf-legend" aria-hidden="true">
            <span>
              <Mark kind="measured" chip /> 장치로 직접 잰 날
            </span>
            <span>
              <span className="lf-kind pub">공개</span> 이 사이트에 올린 날
            </span>
            <span>
              <span className="lf-arrow">←</span> 앞 실험에서 받아 쓴 것
            </span>
          </p>
          <ol className="lab-hub-list">
            {LABS.map((l, i) => (
              <li key={l.no} className={"solo" in l && l.solo ? "lf-col solo" : "lf-col"}>
                <div className="lf">
                  <p className="lf-when">
                    <b>{l.no}</b>
                    <span>{l.when}</span>
                    {l.kind === "실측" ? <Mark kind="measured" chip /> : <span className="lf-kind pub">{l.kind}</span>}
                  </p>
                  <ol className="lf-steps" aria-label={`${l.no} 진행 단계`}>
                    {l.steps.map((st) => (
                      <li key={st}>
                        <span>{st}</span>
                      </li>
                    ))}
                  </ol>
                  <ul className="lf-in" aria-label={i === 0 ? `${l.no}이 남긴 것` : "solo" in l && l.solo ? `${l.no}이 쓴 자료` : `${l.no}이 앞 실험에서 받은 것`}>
                    {l.takes.map((t) => (
                      <li key={t.what}>
                        <span className="lf-from">{t.from}</span>
                        {t.what}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link href={l.href} className="lab-hub-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={l.img.dark ? "lab-hub-thumb lt" : "lab-hub-thumb"} src={l.img.src} width={l.img.w} height={l.img.h} alt="" decoding="async" style={{ objectPosition: l.img.pos }} />
                  {/* 다크 모드용 화면 캡처 — 평소엔 숨겨 두어 받지 않는다 */}
                  {l.img.dark && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="lab-hub-thumb dk" src={l.img.dark} width={l.img.w} height={l.img.h} alt="" loading="lazy" decoding="async" style={{ objectPosition: l.img.pos }} />
                  )}
                  <Mark kind={l.mark} chip>
                    {l.tag}
                  </Mark>
                  <b>{l.title}</b>
                  <span>{l.desc}</span>
                  <dl className="lab-hub-nums">
                    {l.nums.map((n) => (
                      <div key={n.k}>
                        <dt>{n.k}</dt>
                        <dd>
                          <Ticker value={n.v} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <span className="go" aria-hidden="true">
                    {l.go} →
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </main>
      <Footer />
    </div>
  );
}
