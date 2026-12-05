import { BottomNav } from "@/components/layout/bottom-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { ExamDatePrompt } from "@/components/profile/exam-date-prompt";

// Ilova karkasi (UzPrava app dizayni): kompyuterda chapda to'q ko'k sidebar, mobilda pastki menyu.
// Har bir sahifa o'z sarlavhasini PageHeader (components/layout/page-header) bilan chizadi.
// Test sahifasi o'z panelini ishlatadi (bu guruhdan tashqarida)
export default function MainLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <div className="flex min-h-dvh bg-bg">
      <Sidebar />
      <main className="min-w-0 flex-1 max-lg:pb-[calc(64px+env(safe-area-inset-bottom))]">{children}</main>
      <BottomNav />
      {/* Imtihon sanasi belgilanmagan bo'lsa — "Imtihoningiz qachon?" oynasi (test sahifasida chiqmaydi) */}
      <ExamDatePrompt />
    </div>
  );
}
