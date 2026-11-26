import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-4 pt-16 text-center">
      <p className="hanzi text-5xl">?</p>
      <h1 className="mt-2 text-2xl font-extrabold">Không thấy trang này</h1>
      <p className="mt-1 text-sm text-soft">Quay về bài học hôm nay nhé.</p>
      <Link href="/" className="mt-4 inline-flex h-12 items-center rounded-full bg-cinnabar px-5 font-extrabold text-white">
        Về trang chủ
      </Link>
    </div>
  );
}
