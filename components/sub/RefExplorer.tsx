"use client";

/* 참고문헌 찾기 — 검색(제목 · 저자 · 학술지 · 소속 · DOI · 번호) · 인용한 주제로 거르기 · DOI 복사.
   처음 화면(서버 렌더)은 거르지 않은 전체 목록이라 스크립트가 없어도 그대로 읽힌다.
   조건은 주소(?q= · ?topic=)에 남겨 새로 고치거나 공유해도 같은 결과. */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import HoverLink from "@/components/HoverLink";
import type { RefGroup, Reference } from "@/data/references";
import type { TopicTag } from "./refTopics";

export type RefRow = Reference & { topics: string[] };

const norm = (s: string) => s.toLowerCase().replace(/[\s·.,:;()\-–/]+/g, "");

function haystack(r: RefRow) {
  return norm([r.title, r.authors, r.venue, r.affiliation, r.doi, r.pmid, r.extra].filter(Boolean).join(" "));
}

/* 보기 방식(카드 / 촘촘히)은 이 브라우저에 기억한다 */
const VIEW_KEY = "rc-ref-view";
const VIEW_EVENT = "rc-ref-view";
const viewSub = (cb: () => void) => {
  window.addEventListener(VIEW_EVENT, cb);
  return () => window.removeEventListener(VIEW_EVENT, cb);
};
const viewSnap = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === "dense";
  } catch {
    return false;
  }
};
const setView = (dense: boolean) => {
  try {
    localStorage.setItem(VIEW_KEY, dense ? "dense" : "card");
  } catch {
    /* 기억 못 해도 이번 화면은 바뀐다 */
  }
  window.dispatchEvent(new Event(VIEW_EVENT));
};
const SHORT: Record<string, string> = { international: "해외", domestic: "국내", reuse: "재사용 · 재제조", emerging: "대안 · 가능성" };

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 클립보드 API를 못 쓰는 환경(보안 연결이 아닌 미리보기 등)
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export default function RefExplorer({
  groups,
  refs,
  topics,
}: {
  groups: { id: RefGroup; title: string }[];
  refs: RefRow[];
  topics: (TopicTag & { count: number })[];
}) {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const [say, setSay] = useState("");
  const dense = useSyncExternalStore(viewSub, viewSnap, () => false);
  const timer = useRef<number | undefined>(undefined);

  const hay = useMemo(() => new Map(refs.map((r) => [r.id, haystack(r)])), [refs]);
  const tagOf = useMemo(() => new Map(topics.map((t) => [t.slug, t])), [topics]);

  // 주소에 남은 조건 읽기 (처음 한 번)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const q0 = p.get("q") ?? "";
    const t0 = p.get("topic") ?? "";
    if (q0) setQ(q0);
    if (t0 && topics.some((t) => t.slug === t0)) setTopic(t0);
  }, [topics]);

  // 조건을 주소에 반영 (기록은 쌓지 않음)
  useEffect(() => {
    const u = new URL(window.location.href);
    if (q.trim()) u.searchParams.set("q", q.trim());
    else u.searchParams.delete("q");
    if (topic) u.searchParams.set("topic", topic);
    else u.searchParams.delete("topic");
    if (u.href !== window.location.href) window.history.replaceState(window.history.state, "", u);
  }, [q, topic]);

  const nq = norm(q);
  const idQuery = /^\[?(\d{1,3})\]?$/.exec(q.trim());
  const match = useCallback(
    (r: RefRow) => {
      if (topic && !r.topics.includes(topic)) return false;
      if (!nq) return true;
      if (idQuery && Number(idQuery[1]) === r.id) return true;
      return hay.get(r.id)!.includes(nq);
    },
    [topic, nq, idQuery, hay]
  );
  const shown = refs.filter(match);
  const active = !!(nq || topic);

  // 걸러져 숨은 문헌으로 가는 #ref-N 링크를 누르면 조건을 풀어 보이게 함
  useEffect(() => {
    const onHash = () => {
      const m = /^#ref-(\d+)$/.exec(window.location.hash);
      if (!m) return;
      const r = refs.find((x) => x.id === Number(m[1]));
      if (r && !match(r)) {
        setQ("");
        setTopic("");
        requestAnimationFrame(() => document.getElementById(`ref-${r.id}`)?.scrollIntoView());
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [refs, match]);

  const onCopy = async (r: RefRow) => {
    if (!r.doi) return;
    const ok = await copyText(`https://doi.org/${r.doi}`);
    window.clearTimeout(timer.current);
    setCopied(ok ? r.id : null);
    setSay(ok ? `[${r.id}] DOI 링크를 복사했습니다` : "복사하지 못했습니다. DOI를 길게 눌러 직접 복사해 주세요");
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  const reset = () => {
    setQ("");
    setTopic("");
  };

  const curTopic = topic ? tagOf.get(topic) : undefined;

  return (
    <div className={dense ? "rx is-dense" : "rx"}>
      <form className="rx-bar" role="search" aria-label="참고문헌 찾기" onSubmit={(e) => e.preventDefault()}>
        <div className="rx-bar-in">
          <div className="rx-field rx-q">
            <label htmlFor="rx-q">찾기</label>
            <input
              id="rx-q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="제목 · 저자 · 학술지 · 소속 · DOI · 번호"
              autoComplete="off"
              enterKeyHint="search"
            />
          </div>
          <div className="rx-field rx-t">
            <label htmlFor="rx-topic">인용한 주제</label>
            <select id="rx-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">모든 주제</option>
              {topics.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.no} {t.title} ({t.count}편)
                </option>
              ))}
            </select>
          </div>
          <p className="rx-count" aria-live="polite" aria-atomic="true">
            {active ? (
              <>
                <b>{shown.length}</b>편 <span>/ {refs.length}편</span>
              </>
            ) : (
              <>
                전체 <b>{refs.length}</b>편
              </>
            )}
          </p>
          {active && (
            <button type="button" className="rx-reset" onClick={reset}>
              조건 지우기
            </button>
          )}
        </div>
        <div className="rx-jump">
          <nav aria-label="분류로 가기">
            {groups.map((g) => {
              const n = shown.filter((r) => r.group === g.id).length;
              return n ? (
                <a key={g.id} href={`#${g.id}`}>
                  {SHORT[g.id] ?? g.title} <b>{n}</b>
                </a>
              ) : null;
            })}
            <a href="#policy">정책 자료</a>
            <a href="#terms">용어</a>
          </nav>
          <span className="rx-view" role="group" aria-label="보기 방식">
            <button type="button" aria-pressed={!dense} onClick={() => setView(false)}>
              카드
            </button>
            <button type="button" aria-pressed={dense} onClick={() => setView(true)}>
              촘촘히
            </button>
          </span>
        </div>
      </form>

      {curTopic && (
        <p className="rx-note">
          <b>
            {curTopic.no} {curTopic.title}
          </b>{" "}
          페이지 아래 &lsquo;근거 문헌&rsquo;에 실린 학술 문헌입니다. ·{" "}
          <HoverLink href={`/topics/${curTopic.slug}#rc-refs`}>그 페이지에서 보기 →</HoverLink>
        </p>
      )}

      <div className="intro-box ref-stats">
        {groups.map((g) => {
          const n = shown.filter((r) => r.group === g.id).length;
          return n ? (
            <a key={g.id} href={`#${g.id}`}>
              <b>{n}</b>
              <span>{g.title}</span>
            </a>
          ) : (
            <span key={g.id} className="is-empty" aria-label={`${g.title} 0편`}>
              <b>0</b>
              <span>{g.title}</span>
            </span>
          );
        })}
      </div>

      {active && shown.length === 0 && (
        <div className="rx-empty">
          <p>
            조건에 맞는 문헌이 없습니다. 영문 제목은 핵심 낱말 하나(예: <i>relithiation</i>)로, 국내 문헌은 학술지 이름(예: 자원리싸이클링)으로 찾아 보세요.
          </p>
          <button type="button" className="rx-reset" onClick={reset}>
            조건 지우기
          </button>
        </div>
      )}

      {groups.map((g) => {
        const list = shown.filter((r) => r.group === g.id);
        const total = refs.filter((r) => r.group === g.id).length;
        return (
          <section key={g.id} id={g.id} className="ref-group" hidden={list.length === 0} aria-labelledby={`h-${g.id}`}>
            <h2 id={`h-${g.id}`}>
              {g.title} <span className="rx-n">{active ? `${list.length} / ${total}편` : `${total}편`}</span>
            </h2>
            <ol className="ref-list">
              {list.map((r) => (
                <li key={r.id} className="ref-item" id={`ref-${r.id}`}>
                  <span className="rid">[{r.id}]</span>
                  <div>
                    <div className="rt">{r.title}</div>
                    <div className="rm">
                      {r.authors} · {r.venue}
                      {r.affiliation ? ` · ${r.affiliation}` : ""}
                    </div>
                    <div className="rm rx-ids">
                      {r.doi && (
                        <>
                          <a className="doi" href={`https://doi.org/${r.doi}`} target="_blank" rel="noopener noreferrer">
                            doi:{r.doi}
                          </a>
                          <button
                            type="button"
                            className="rx-copy"
                            data-done={copied === r.id || undefined}
                            onClick={() => onCopy(r)}
                            aria-label={`[${r.id}] DOI 링크 복사`}
                          >
                            {copied === r.id ? "복사됨" : "복사"}
                          </button>
                        </>
                      )}
                      {r.pmid && <span>PMID {r.pmid}</span>}
                      {r.extra && <span>{r.extra}</span>}
                    </div>
                    {r.topics.length > 0 && (
                      <div className="rx-tags">
                        <span className="rx-tags-h">인용한 주제</span>
                        {r.topics.map((s) => {
                          const t = tagOf.get(s)!;
                          return (
                            <HoverLink key={s} href={`/topics/${s}#ref-${r.id}`} title={`${t.no} ${t.title}`} aria-label={`${t.no} ${t.title} 페이지의 근거 문헌 ${r.id}번`}>
                              {t.no}
                            </HoverLink>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </div>
  );
}
