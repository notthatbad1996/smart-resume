import { SectionOutline } from "./section-outline"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { List } from "lucide-react"

export function SectionOutlineFAB() {
  return (
    <Sheet>
      <SheetTrigger
        className="xl:hidden fixed bottom-24 left-4 z-30 size-10 rounded-xl shadow-lg border border-border/60 bg-background/90 backdrop-blur-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all active:scale-95"
        title="板块导航"
        aria-label="打开板块导航"
      >
        <List className="size-4" />
      </SheetTrigger>
      <SheetContent side="left" className="w-[240px] p-0">
        <SectionOutline />
      </SheetContent>
    </Sheet>
  )
}

export default SectionOutlineFAB
