import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TagInput } from "@/components/app/tag-input"
import { Plus } from "lucide-react"
import { ItemCardHeader } from "./item-card-header"
import { ItemToolbar } from "./sortable-list"
import type { Skill } from "@/types/resume"

interface SkillSectionProps {
  items: Skill[]
  onChange: (items: Skill[]) => void
  sectionIndex?: number
}

const SKILL_SUGGESTIONS_BY_CATEGORY: Record<string, string[]> = {
  编程语言: ["JavaScript", "TypeScript", "Python", "Java", "Go", "C++", "Rust", "Swift", "Kotlin", "PHP", "Ruby"],
  前端框架: ["React", "Vue", "Angular", "Svelte", "Next.js", "Nuxt", "Vite", "Webpack", "Taro", "React Native"],
  后端框架: ["Spring Boot", "Django", "Flask", "Express", "Nest.js", "FastAPI", "Gin", "Rails", "Laravel"],
  数据库: ["MySQL", "PostgreSQL", "MongoDB", "Redis", "Elasticsearch", "ClickHouse", "TiDB", "Cassandra"],
  中间件: ["Kafka", "RabbitMQ", "RocketMQ", "Nginx", "Envoy", "Istio", "gRPC"],
  移动端: ["iOS", "Android", "Flutter", "React Native", "SwiftUI", "Jetpack Compose"],
  算法: ["TensorFlow", "PyTorch", "PaddlePaddle", "Transformers", "ONNX", "Ray"],
  设计工具: ["Figma", "Sketch", "Photoshop", "Illustrator", "After Effects", "Principle"],
  云服务: ["AWS", "GCP", "Azure", "阿里云", "腾讯云", "Cloudflare", "Vercel"],
  容器化: ["Docker", "Kubernetes", "Helm", "Istio", "Docker Compose"],
  协作工具: ["Git", "Jira", "Confluence", "Notion", "Slack", "Linear"],
}

function getSuggestions(category: string): string[] {
  if (SKILL_SUGGESTIONS_BY_CATEGORY[category]) {
    return SKILL_SUGGESTIONS_BY_CATEGORY[category]
  }
  return [
    "JavaScript", "TypeScript", "Python", "Java", "Go",
    "React", "Vue", "Node.js", "Docker", "MySQL",
    "Redis", "Git", "Figma",
  ]
}

function countSkills(items: string[]): number {
  return items.filter((s) => s.trim()).length
}

export function SkillSection({ items, onChange, sectionIndex }: SkillSectionProps) {
  const updateItem = (i: number, item: Skill) => {
    const next = [...items]
    next[i] = item
    onChange(next)
  }

  const moveItem = (from: number, to: number) => {
    if (from === to) return
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onChange(next)
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <Card
          key={item.id}
          data-section-index={sectionIndex}
          data-item-index={index}
          className="border-border/60 bg-secondary/20 hover:bg-secondary/30 transition-colors"
        >
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between -mb-1 gap-2">
              <ItemCardHeader
                index={index}
                title={item.category}
                subtitle={`${countSkills(item.items)} 项`}
                placeholder="新技能分类"
              />
              <ItemToolbar
                onMoveUp={index > 0 ? () => moveItem(index, index - 1) : undefined}
                onMoveDown={index < items.length - 1 ? () => moveItem(index, index + 1) : undefined}
                onDelete={() => onChange(items.filter((_, i) => i !== index))}
              />
            </div>

            <div>
              <Label className="text-[11px] text-muted-foreground mb-1 block">分类</Label>
              <Input
                value={item.category}
                onChange={(e) => updateItem(index, { ...item, category: e.target.value })}
                placeholder="编程语言 / 框架 / 工具"
              />
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground mb-1.5 block">技能项</Label>
              <TagInput
                value={item.items}
                onChange={(tags) => updateItem(index, { ...item, items: tags })}
                suggestions={getSuggestions(item.category)}
                placeholder="输入技能后回车"
              />
            </div>
          </CardContent>
        </Card>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          onChange([...items, { id: crypto.randomUUID(), category: "", items: [] }])
        }
        className="w-full border-dashed"
      >
        <Plus className="size-3.5" />
        添加技能分类
      </Button>
    </div>
  )
}
