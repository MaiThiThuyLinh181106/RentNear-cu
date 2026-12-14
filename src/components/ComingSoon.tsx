import { MiniAppHeader } from "./MiniAppHeader";

export function ComingSoon({ title, emoji, text }: { title: string; emoji: string; text: string }) {
  return (
    <>
      <MiniAppHeader title={title} />
      <main className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
        <span className="text-5xl" aria-hidden>
          {emoji}
        </span>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-gray-500">{text}</p>
      </main>
    </>
  );
}
