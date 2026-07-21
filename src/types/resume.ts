import { z } from "zod"

export const BasicInfoSchema = z.object({
  name: z.string().min(1, "姓名必填"),
  title: z.string().min(1, "求职意向必填"),
  email: z.string().email("邮箱格式有误"),
  phone: z.string().min(1, "手机号必填"),
  location: z.string().optional(),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
  summary: z.string().optional(),
})

export const EducationSchema = z.object({
  id: z.string(),
  school: z.string().min(1),
  major: z.string().min(1),
  degree: z.string().min(1),
  startDate: z.string(),
  endDate: z.string(),
  highlights: z.array(z.string()),
})

export const ExperienceSchema = z.object({
  id: z.string(),
  company: z.string().min(1),
  role: z.string().min(1),
  startDate: z.string(),
  endDate: z.string(),
  bullets: z.array(z.string()),
})

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  role: z.string().optional(),
  description: z.string().optional(),
  bullets: z.array(z.string()),
  link: z.string().optional(),
})

export const SkillSchema = z.object({
  id: z.string(),
  category: z.string().min(1),
  items: z.array(z.string()),
})

export const CustomItemSchema = z.object({
  id: z.string(),
  content: z.string(),
})

export const SectionSchema = z.discriminatedUnion("kind", [
  z.object({ id: z.string().default(() => crypto.randomUUID()), kind: z.literal("basic"), title: z.string(), fields: BasicInfoSchema }),
  z.object({ id: z.string().default(() => crypto.randomUUID()), kind: z.literal("education"), title: z.string(), items: z.array(EducationSchema) }),
  z.object({ id: z.string().default(() => crypto.randomUUID()), kind: z.literal("experience"), title: z.string(), items: z.array(ExperienceSchema) }),
  z.object({ id: z.string().default(() => crypto.randomUUID()), kind: z.literal("project"), title: z.string(), items: z.array(ProjectSchema) }),
  z.object({ id: z.string().default(() => crypto.randomUUID()), kind: z.literal("skill"), title: z.string(), items: z.array(SkillSchema) }),
  z.object({ id: z.string().default(() => crypto.randomUUID()), kind: z.literal("custom"), title: z.string(), items: z.array(CustomItemSchema) }),
])

export const ResumeSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "简历名称必填"),
  sections: z.array(SectionSchema).min(1, "至少一个模块"),
  meta: z.object({
    templateId: z.string().default("classic"),
    skeleton: z.enum(["1col", "2col"]).optional(),
    layout: z.any().optional(),
    theme: z.any().optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
})

export type BasicInfo = z.infer<typeof BasicInfoSchema>
export type Education = z.infer<typeof EducationSchema>
export type Experience = z.infer<typeof ExperienceSchema>
export type Project = z.infer<typeof ProjectSchema>
export type Skill = z.infer<typeof SkillSchema>
export type CustomItem = z.infer<typeof CustomItemSchema>
export type ResumeSection = z.infer<typeof SectionSchema>
export type Resume = z.infer<typeof ResumeSchema>
