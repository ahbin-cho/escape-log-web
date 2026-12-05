// 만든 이미지를 휴대폰은 공유 창으로, 공유가 안 되는 기기(PC 등)는 파일로 내려받는다.
//
// 한 번 누르면 이미지는 최대 1장만 저장되게 한다(2026-12-05: 달력·영수증 공유 때 2장씩 저장되던 문제).
//  · 예전엔 share() 가 실패하면 무조건 내려받기로 넘겼다. 그런데 공유 창이 이미 열려 사진에 저장한 뒤에도
//    share() 가 실패로 끝나는 경우가 있어(브라우저마다 다름) 내려받기가 한 장 더 생겼다.
//    → 공유 창을 열 수 있는 기기에서는 내려받기로 넘기지 않는다.
//  · 휴대폰은 '누른 직후'에만 공유 창을 허락한다. 이미지를 만드는 사이 그 시간이 지나면 share() 가 곧바로
//    NotAllowedError 로 거절된다(공유 창이 안 열림). 이때만 미리보기 창을 띄워 "한 번 더 누르면 저장"으로 받는다.
//  · 사용자가 공유 창을 닫은 경우(AbortError)는 조용히 끝낸다.
//  · 공유가 진행 중이면 다시 눌러도 무시한다.
//  · 데스크톱은 공유 창 대신 바로 내려받기. 파일 공유에는 제목·문구를 같이 넘기지 않는다(받는 앱에 따로 붙는 것 방지).
//    data 는 호출하는 쪽 호환용으로만 받아 둔다.

let inFlight = false;

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// 공유 창은 휴대폰(터치 화면)에서만 쓴다. 데스크톱(Mac 등) 공유 창은 이미지를 '파일'과 '그림'
// 두 가지로 넘겨서 받는 앱에 2장이 붙는 일이 있었다(2026-12-05) → 데스크톱은 바로 내려받기.
function isTouchPhone(): boolean {
  try {
    return window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(pointer: fine)").matches;
  } catch {
    return false;
  }
}

function canShareFile(file: File): boolean {
  try {
    return isTouchPhone() && typeof navigator.share === "function" && !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
}

// 공유 창이 거절됐을 때: 만든 이미지를 보여 주고 버튼을 한 번 더 누르게 한다(그 누름으로 공유 창이 열린다).
function showRetry(file: File, data: { title?: string; text?: string }) {
  const url = URL.createObjectURL(file);
  const wrap = document.createElement("div");
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-label", "이미지 저장");
  wrap.style.cssText =
    "position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.72)";
  wrap.innerHTML = `
    <div style="width:100%;max-width:340px;background:#F5F0E6;border:3px solid #1D1D1D;border-radius:20px;box-shadow:6px 6px 0 #000;padding:16px;text-align:center;color:#1D1D1D;font-family:Pretendard,system-ui,sans-serif">
      <p style="margin:0 0 10px;font-weight:800;font-size:15px">이미지가 준비됐어요</p>
      <img src="${url}" alt="만든 이미지" style="display:block;width:100%;max-height:52vh;object-fit:contain;border-radius:10px;border:2px solid #1D1D1D;background:#fff" />
      <p style="margin:8px 0 0;font-size:12px;color:rgba(29,29,29,.6)">버튼이 안 되면 이미지를 길게 눌러 저장해도 돼요</p>
      <button data-act="share" style="margin-top:12px;width:100%;padding:13px 0;border:2px solid #1D1D1D;border-radius:12px;background:#E49A4A;font-weight:800;font-size:15px;box-shadow:3px 3px 0 #1D1D1D;color:#1D1D1D">저장·공유하기</button>
      <button data-act="close" style="margin-top:6px;width:100%;padding:10px 0;border:0;background:none;font-size:13px;color:rgba(29,29,29,.6);text-decoration:underline">닫기</button>
    </div>`;
  const close = () => {
    wrap.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  wrap.addEventListener("click", async (e) => {
    const act = (e.target as HTMLElement).closest("[data-act]")?.getAttribute("data-act");
    if (e.target === wrap || act === "close") return close();
    if (act !== "share") return;
    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      // 방금 누른 것인데도 거절되면(드묾) 그때만 내려받기
      if (err instanceof Error && err.name === "NotAllowedError") download(file);
    }
    close();
  });
  document.body.appendChild(wrap);
}

export async function shareOrDownload(file: File, data: { title?: string; text?: string } = {}): Promise<void> {
  if (inFlight) return;
  if (!canShareFile(file)) {
    download(file);
    return;
  }
  inFlight = true;
  try {
    await navigator.share({ files: [file] });
  } catch (err) {
    if (err instanceof Error && err.name === "NotAllowedError") showRetry(file, data);
    // AbortError(닫음)·그 밖의 실패: 공유 창이 이미 열렸을 수 있으니 내려받기로 넘기지 않는다
  } finally {
    inFlight = false;
  }
}
