"use client";
/* 2절 장치 사진(눌러서 크게) · 원자료 CSV(눌러서 앞부분 미리보기) */
import { useRef, useState, type ReactNode } from "react";

export type Photo = { src: string; w: number; h: number; alt: string; cap: ReactNode };

export function PhotoPair({ photos, caption }: { photos: Photo[]; caption: ReactNode }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [big, setBig] = useState<Photo | null>(null);
  const open = (p: Photo) => {
    setBig(p);
    dlg.current?.showModal();
  };
  return (
    <figure className="rc-panel lab-photos" aria-labelledby="lab-photo-cap">
      {photos.map((p) => (
        <div key={p.src}>
          <button type="button" className="lab-photo-btn" onClick={() => open(p)} aria-label={`사진 크게 보기: ${p.alt}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} width={p.w} height={p.h} alt={p.alt} loading="lazy" decoding="async" />
            <span className="lab-photo-zoom" aria-hidden="true">
              ⤢ 크게
            </span>
          </button>
          <p>{p.cap}</p>
        </div>
      ))}
      <figcaption id="lab-photo-cap">{caption}</figcaption>
      <dialog ref={dlg} className="lab-lightbox" onClick={(e) => e.target === e.currentTarget && dlg.current?.close()} aria-label="사진 크게 보기">
        {big && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={big.src} width={big.w} height={big.h} alt={big.alt} />
            <p>{big.cap}</p>
          </>
        )}
        <form method="dialog">
          <button type="submit" className="lab-btn sm">
            닫기
          </button>
        </form>
      </dialog>
    </figure>
  );
}

/* CSV 열 이름 → 뜻 */
const COL: Record<string, string> = {
  time_s: "시간(초)",
  phase: "가열(heat) · 냉각(cool)",
  current_mA: "히터 전류(mA)",
  bus_V: "5 V 버스 전압(V)",
  bus_mV: "5 V 버스 전압(mV)",
  ds_C: "셀 표면 온도 · DS18B20(°C)",
  ntc_C: "주변 온도 · NTC(°C)",
  seq: "측정 순번",
  dT_C: "ΔT = 셀 − 주변 − 처음 차이(°C)",
  slope_Cps: "최근 10초 상승 속도(°C/s)",
  eta_s: "4 °C 도달 예측(초, 빈칸 = 예측 안 함)",
  risk: "위험 점수",
  level: "판정 단계",
  heater: "히터 켜짐",
  tripped: "차단 잠금(1 = 잠김)",
  pc_time: "PC가 받은 시각",
  pc_ms: "PC 시각(ms)",
  esp_ms: "ESP32가 잰 시각(ms)",
  tx: "보낸 횟수(1 = 한 번에)",
  rtt_ms: "왕복 지연(ms, 0 = 버퍼에서 늦게)",
  duplicate: "중복 수신(1 = 다시 받은 것)",
};

const parse = (txt: string) =>
  txt
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split(","));

export type CsvFile = { f: string; h: string; d: string };

function Peek({ f }: { f: string }) {
  const [rows, setRows] = useState<string[][] | null>(null);
  const [err, setErr] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && !rows && !err) {
      try {
        const r = await fetch(`/lab/${f}`);
        if (!r.ok) throw new Error(String(r.status));
        setRows(parse(await r.text()));
      } catch {
        setErr(true);
      }
    }
  };
  const head = rows?.[0] ?? [];
  const body = rows?.slice(1) ?? [];
  const known = head.filter((c) => COL[c]);
  return (
    <>
      <button type="button" className="lab-peek-btn" aria-expanded={open} onClick={toggle}>
        {open ? "미리보기 닫기" : "앞 8줄 미리보기"}
      </button>
      {open && (
        <div className="lab-peek">
          {err && <p>파일을 불러오지 못했어요. 내려받아서 열어 주세요.</p>}
          {!err && !rows && <p>불러오는 중…</p>}
          {rows && (
            <>
              <p className="lab-peek-meta">
                {body.length.toLocaleString()}줄 · 열 {head.length}개
              </p>
              <div className="lab-peek-scroll">
                <table>
                  <thead>
                    <tr>
                      {head.map((c, i) => (
                        <th key={i} scope="col" title={COL[c]}>
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {body.slice(0, 8).map((r, i) => (
                      <tr key={i}>
                        {head.map((_, k) => (
                          <td key={k}>{r[k] ?? ""}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {known.length > 0 && (
                <dl className="lab-peek-cols">
                  {known.map((c) => (
                    <div key={c}>
                      <dt className="lab-mono">{c}</dt>
                      <dd>{COL[c]}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}

export function CsvFiles({ files }: { files: CsvFile[] }) {
  return (
    <ul className="lab-files">
      {files.map((f) => (
        <li key={f.f}>
          <div className="lab-file">
            <a href={`/lab/${f.f}`} download>
              <b>{f.h}</b>
              <span className="lab-mono">{f.f}</span>
              <span>{f.d}</span>
              <span className="lab-file-dl" aria-hidden="true">
                내려받기 ↓
              </span>
            </a>
            <Peek f={f.f} />
          </div>
        </li>
      ))}
    </ul>
  );
}
