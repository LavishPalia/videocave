import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const VIDEO_CATEGORIES = [
  "All",
  "General",
  "Music",
  "Gaming",
  "Education",
  "Technology",
  "Programming",
  "Entertainment",
  "Sports",
  "News",
  "Lifestyle",
] as const;

interface CategoryPillsProps {
  selectedCategory: string;
  onSelect: (category: string) => void;
  categories?: readonly string[];
}

const CategoryPills = ({
  selectedCategory,
  onSelect,
  categories = VIDEO_CATEGORIES,
}: CategoryPillsProps) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scrollBy = (offset: number) => {
    scrollRef.current?.scrollBy({ left: offset, behavior: "smooth" });
  };

  return (
    <div className="relative flex items-center gap-1 mb-4">
      <button
        type="button"
        onClick={() => scrollBy(-220)}
        aria-label="Scroll categories left"
        className="hidden sm:flex items-center justify-center shrink-0 size-8 rounded-full hover:bg-secondary text-foreground transition-colors"
      >
        <ChevronLeft size={18} />
      </button>

      <div
        ref={scrollRef}
        className="flex items-center gap-2 overflow-x-auto scrollbar-hidden py-1"
      >
        {categories.map((category) => {
          const isActive = category === selectedCategory;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onSelect(category)}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-foreground text-background"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => scrollBy(220)}
        aria-label="Scroll categories right"
        className="hidden sm:flex items-center justify-center shrink-0 size-8 rounded-full hover:bg-secondary text-foreground transition-colors"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
};

export default CategoryPills;
