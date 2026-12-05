import type { Metadata } from "next";
import { josa } from "@/lib/josa";
import Link from "next/link";
import Image from "next/image";
import { decodeRecap } from "@/lib/recap/code";
import { buildReceipt } from "@/lib/recap/build";
import { DEFAULT_OG_IMAGE } from "@/lib/site";
import { BTN_PRIMARY } from "@/lib/ui";
import { MASCOT } from "@/lib/quiz";
import Receipt from "@/components/recap/Receipt";
import SharedCompat from "@/components/recap/SharedCompat";

// 친구가 공유한 영수증. 내용은 전부 주소의 코드에 있다(서버 저장·DB 조회 없음).
// 미리보기 이미지는 결과마다 서버에서 그리지 않고 고정 이미지를 쓴다(서버 비용 0).
type Props = { params: { code: string } };

export function generateMetadata({ params }: Props): Metadata {
  const shared = decodeRecap(params.code);
  if (!shared) return { title: "찢어진 영수증", robots: { index: false } };
  const r = buildReceipt(shared, "친구");
  const title = `${r.name}의 방탈출 영수증`;
  const description = `${r.combo} · ${r.paper.kind}. 너도 자물쇠 풀고 영수증 뽑아 봐.`;
  return {
    title,
    description,
    // 사람마다 주소가 달라 끝없이 생기는 페이지라 검색에는 올리지 않는다.
    robots: { index: false, follow: true },
    openGraph: { title, description, images: [DEFAULT_OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function SharedRecapPage({ params }: Props) {
  const shared = decodeRecap(params.code);

  if (!shared) {
    return (
      <section className="mx-auto max-w-sm py-10 text-center">
        <Image src={MASCOT.image} alt="" width={96} height={96} className="mx-auto h-24 w-24 object-contain" />
        <h1 className="mt-3 font-display text-2xl">영수증이 찢어졌어요</h1>
        <p className="mt-2 text-sm text-cream/70 [word-break:keep-all]">주소가 중간에 잘렸거나 바뀐 것 같아요. 내 영수증은 바로 뽑을 수 있어요.</p>
        <Link href="/recap" className={`${BTN_PRIMARY} mt-6 block`}>
          🧾 내 영수증 뽑기
        </Link>
      </section>
    );
  }

  const r = buildReceipt(shared, "친구");
  const code = encodeURIComponent(r.code);
  return (
    <div className="mx-auto max-w-xl space-y-8 pb-10">
      <p className="text-center text-[12px] font-extrabold tracking-[0.2em] text-cream/55">
        {r.name}의 방탈출 영수증 · <span style={{ color: r.paper.accent }}>{r.paper.kind}</span>
      </p>
      <div className="px-2">
        <Receipt {...r} />
      </div>

      <section className="mx-auto max-w-[360px] text-center">
        <Link href={`/recap?from=${code}`} className={`${BTN_PRIMARY} block`}>
          🧾 나도 영수증 뽑기
        </Link>
        <p className="mt-2 text-[12.5px] text-cream/65 [word-break:keep-all]">
          자물쇠 7개, 1분이면 끝나. 다 뽑으면 {josa(r.name, "이랑/랑")} 궁합이 바로 나와.
        </p>
      </section>

      <SharedCompat friend={shared.quiz} />
    </div>
  );
}
