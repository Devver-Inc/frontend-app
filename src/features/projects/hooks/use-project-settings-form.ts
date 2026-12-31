import { zodResolver } from "@hookform/resolvers/zod"
import { useMemo } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { useUpdateProject } from "@/features/projects/hooks/use-update-project"
import { projectSettingsSchema } from "@/features/projects/schemas/project.schema"
import type {
  Project,
  ProjectSettingsValues,
} from "@/features/projects/types/project.types"
import { getFirstErrorMessage } from "@/lib/utils/form-errors"

const toFormValues = (project: Project): ProjectSettingsValues => ({
  description: project.description ?? "",
  size: project.size,
  commentPermission: project.overlayAccessControl.commentPermission,
})

export function useProjectSettingsForm(project: Project) {
  const updateProject = useUpdateProject(project.id)
  const savedValues = useMemo(() => toFormValues(project), [project])
  const form = useForm({
    resolver: zodResolver(projectSettingsSchema),
    values: savedValues,
  })
  const [description, size, commentPermission] = useWatch({
    control: form.control,
    name: ["description", "size", "commentPermission"],
  })

  const isDirty =
    description.trim() !== savedValues.description ||
    size !== savedValues.size ||
    commentPermission !== savedValues.commentPermission

  const save = form.handleSubmit(
    (input) =>
      updateProject.mutate(
        {
          description: input.description,
          size: input.size,
          overlayAccessControl: { commentPermission: input.commentPermission },
        },
        { onSuccess: () => toast.success("Changes saved.") }
      ),
    (errors) => toast.error(getFirstErrorMessage(errors))
  )

  return { form, isDirty, isSaving: updateProject.isPending, save }
}
