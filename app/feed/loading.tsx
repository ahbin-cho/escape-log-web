import Loader from "@/components/Loader";

// 이 페이지만 로딩 화면을 둔다. 사이트 전체(app/loading.tsx)에 두면 없는 주소도 404 대신 200(가짜 404)이 돼서 뺐다(2026-11-30, 구글 서치 콘솔 noindex 경고).
export default function Loading() {
  return <Loader />;
}
