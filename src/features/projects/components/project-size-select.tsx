import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PROJECT_SIZES } from "@/features/projects/schemas/project.schema"
import type { ProjectSize } from "@/features/projects/types/project.types"

// The quotas of the API, which does not expose them.
const SIZE_LABELS: Record<ProjectSize, string> = {
  s: "Small: 4 GB of memory, 1 CPU, 20 GB of disk",
  m: "Medium: 8 GB of memory, 2 CPUs, 40 GB of disk",
  l: "Large: 16 GB of memory, 4 CPUs, 100 GB of disk",
}

type ProjectSizeSelectProps = {
  value: ProjectSize
  onChange: (value: ProjectSize) => void
}

export function ProjectSizeSelect({ value, onChange }: ProjectSizeSelectProps) {
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as ProjectSize)}
    >
      <SelectTrigger aria-label="Project size" className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PROJECT_SIZES.map((size) => (
          <SelectItem key={size} value={size}>
            {SIZE_LABELS[size]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
