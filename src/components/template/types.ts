import { z } from "zod"

export type Skeleton = "1col" | "2col"

export interface ColumnConfig {
  width: number
}

export interface SectionPlacement {
  sectionId: string
  column: "left" | "right"
  order: number
}

export interface LayoutConfig {
  columns: {
    left?: ColumnConfig
    right?: ColumnConfig
  }
  placement: SectionPlacement[]
}

export interface ThemeConfig {
  sidebarBg: string
  sidebarText: string
  sidebarAccent: string
  mainBg: string
  mainText: string
  accentColor: string
  fontFamily: string
  fontSize: {
    sidebarTitle: number
    sidebarItemTitle: number
    sidebarBody: number
    mainTitle: number
    mainItemTitle: number
    mainBody: number
  }
  spacing: {
    sectionGap: number
    itemGap: number
  }
}

export interface TemplatePreset {
  id: string
  name: string
  skeleton: Skeleton
  layout: LayoutConfig
  theme: ThemeConfig
}

export const LayoutConfigSchema: z.ZodType<LayoutConfig> = z.object({
  columns: z.object({
    left: z.object({ width: z.number() }).optional(),
    right: z.object({ width: z.number() }).optional(),
  }),
  placement: z.array(z.object({
    sectionId: z.string(),
    column: z.enum(["left", "right"]),
    order: z.number(),
  })),
})

export const ThemeConfigSchema: z.ZodType<ThemeConfig> = z.object({
  sidebarBg: z.string(),
  sidebarText: z.string(),
  sidebarAccent: z.string(),
  mainBg: z.string(),
  mainText: z.string(),
  accentColor: z.string(),
  fontFamily: z.string(),
  fontSize: z.object({
    sidebarTitle: z.number(),
    sidebarItemTitle: z.number(),
    sidebarBody: z.number(),
    mainTitle: z.number(),
    mainItemTitle: z.number(),
    mainBody: z.number(),
  }),
  spacing: z.object({
    sectionGap: z.number(),
    itemGap: z.number(),
  }),
})
