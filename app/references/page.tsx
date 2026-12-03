import type { Metadata } from "next";
import { refGroups, refTotal, references } from "@/data/references";
import PageHead from "@/components/PageHead";
import Mark from "@/components/Mark";
import RefExplorer, { type RefRow } from "@/components/sub/RefExplorer";
import { citedCount, topicTags, topicsCiting } from "@/components/sub/refTopics";
import Footer from "@/components/Footer";
import { TERMS, TERM_GROUPS, termLabel } from "@/data/glossary";

export const metadata: Metadata = { title: "참고문헌" };

const policy = [
  ["EU 배터리 규정", "재생원료 의무 사용 비율, 금속 추출률, 재활용 효율 목표, 탄소발자국 신고, 공급망 실사, 배터리 여권", "KOTRA 해설자료 및 언론 보도"],
  ["사용후배터리법", "2026년 5월 국무회의 의결, 공포 후 1년 시행 · 전주기 이력관리, 재생원료 인증제, 탈거 전 성능평가", "정부 발표 및 언론 보도"],
  ["재생원료 인증 시범사업", "2026년 6월, 재활용 기업 6곳 · 한국환경공단 협약", "정부 부처 발표"],
  ["발생량 전망", "2023년 2,355개 → 2030년 10만 7,500개", "환경 당국 추정치"],
  ["세계 시장", "2040년 전기차 폐차 4,227만 대, 시장 2,000억 달러 이상", "정부 정책자료 인용 추산치"],
];

const rows: RefRow[] = references.map((r) => ({ ...r, topics: topicsCiting(r.id) }));
const tags = topicTags.map((t) => ({ ...t, count: citedCount(t.slug) }));

export default function ReferencesPage() {
  return (
    <>
      <main id="main">
      <PageHead
        crumbs={[{ href: "/", label: "홈" }, { label: "참고문헌" }]}
        en="REFERENCES"
        name="참고문헌"
        title={`검증된 문헌 ${refTotal}편`}
        tag="DOI · PMID · PMCID 또는 KCI 등재번호를 개별 조회해 서지사항을 대조했습니다."
        art={{ src: "/sub/references.webp", w: 812, h: 400 }}
        lead="주제 페이지 본문의 번호는 모두 이 목록을 가리킵니다. 제목 · 저자 · 학술지로 찾고, 어느 주제가 인용했는지로 거를 수 있어요. 맨 아래에는 정책 자료와 용어 풀이를 모았습니다."
        no="REF"
        rows={[
          { k: "학술 문헌", v: <Mark kind="paper">{refTotal}편</Mark> },
          { k: "정책 자료", v: <Mark kind="policy">{policy.length}건</Mark> },
          { k: "서지 오류", v: "0건" },
          { k: "용어", v: `${TERMS.length}개` },
        ]}
      />
      <div className="container">
        <RefExplorer groups={refGroups} refs={rows} topics={tags} />

        <section id="policy" className="ref-group">
          <h2>정책 자료</h2>
          <p style={{ margin: "16px 0", fontSize: "var(--fs-sm)", color: "var(--muted)" }}>
            아래 자료는 학술 문헌이 아니라 공공기관 발표와 언론 보도입니다. 제도는 개정될 수 있으므로 인용 시점의 최신 내용을 다시 확인해야 합니다.
          </p>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="표">
            <table>
              <thead>
                <tr>
                  <th scope="col">구분</th>
                  <th scope="col">내용</th>
                  <th scope="col">출처 성격</th>
                </tr>
              </thead>
              <tbody>
                {policy.map((p) => (
                  <tr key={p[0]}>
                    {p.map((c, i) => (
                      <td key={i} style={i === 0 ? { fontWeight: 700, color: "var(--ink)", whiteSpace: "nowrap" } : undefined}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ref-group">
          <h2>검증 방법과 한계</h2>
          <ul className="bullets" style={{ marginTop: 16, fontSize: "var(--fs-sm)" }}>
            <li>{refTotal}편 전부 실존 확인, 서지 오류 0건. 36~41번은 재제조, 42~44번은 재사용, 45~49번은 업사이클링, 50~54번은 잔존수명 진단, 55~61번은 안전 관리, 62~68번은 자동화 해체, 69~72번은 부산물 회수 페이지 보강 때(2026년 9월), 106~107번(노화 원리)은 LAB 04 잔존수명 진단실을 만들며(2026년 12월) 추가했습니다. 다만 재사용 · 재제조 문헌 1편([23])은 동료심사를 거치지 않은 프리프린트입니다.</li>
            <li>국제 저널 다수는 전문 접근이 제공되지 않아 요약 내용은 초록 수준에 근거합니다. 상세 실험 조건과 그래프 수치는 원문 확인이 필요합니다.</li>
            <li>신기술 성능 수치는 대부분 단일 조성의 정제된 시료에서 얻은 실험실 값입니다. 실현 가능성 등급은 문헌 서술에 근거한 판단이며 TRL 평가가 아닙니다.</li>
            <li>기업 공정 설명은 기업이 공개한 정보이며, 회수율 95%와 CO₂ 70% 절감은 기업 자체 발표 기준입니다.</li>
            <li>[15]의 공저자 표기가 출처마다 &quot;김중&quot;과 &quot;김범중&quot;으로 엇갈리며, KCI BibTeX 원본 기준으로 김범중이 맞습니다.</li>
          </ul>
        </section>
        <section id="terms" className="ref-group" aria-labelledby="h-terms">
          <h2 id="h-terms">
            용어 <span className="rx-n">{TERMS.length}개 · 본문의 점선 밑줄을 누르면 같은 풀이가 떠요</span>
          </h2>
          <div className="ref-terms">
            {TERM_GROUPS.map((g) => (
              <div key={g} className="ref-terms-g">
                <h3>{g}</h3>
                <dl>
                  {TERMS.filter((t) => t.group === g).map((t) => (
                    <div key={t.id} id={`term-${t.id}`}>
                      <dt>{termLabel(t)}</dt>
                      <dd>{t.d}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>
        <div style={{ height: 96 }} />
      </div>
      </main>
      <Footer />
    </>
  );
}
