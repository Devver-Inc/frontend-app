import { useNavigate } from "@tanstack/react-router"
import { Controller } from "react-hook-form"
import { toast } from "sonner"
import { ConfirmByNameDialog } from "@/components/common/confirm-by-name-dialog"
import { SettingsRow } from "@/components/common/section"
import { UnsavedChangesBar } from "@/components/common/unsaved-changes-bar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { CommentPermissionRadios } from "@/features/projects/components/comment-permission-radios"
import { ProjectSizeSelect } from "@/features/projects/components/project-size-select"
import { useDeleteProject } from "@/features/projects/hooks/use-delete-project"
import { useProjectSettingsForm } from "@/features/projects/hooks/use-project-settings-form"
import type { Project } from "@/features/projects/types/project.types"
import { formatDate, formatDateTime } from "@/lib/utils/format-date"

export function ProjectSettingsTab({ project }: { project: Project }) {
  const navigate = useNavigate()
  const { form, isDirty, isSaving, save } = useProjectSettingsForm(project)
  const deleteProject = useDeleteProject()
  const creator = project.createdBy?.name ?? project.createdBy?.email

  const onConfirmDelete = () =>
    deleteProject.mutate(project.id, {
      onSuccess: () => {
        toast.success("Project deleted.")
        void navigate({ to: "/projects" })
      },
    })

  return (
    <div>
      <SettingsRow title="Description">
        <Controller
          name="description"
          control={form.control}
          render={({ field }) => (
            <Textarea
              {...field}
              aria-label="Description"
              maxLength={256}
              rows={3}
            />
          )}
        />
      </SettingsRow>

      <SettingsRow
        title="Size"
        description="Shared by everything the project runs."
      >
        <Controller
          name="size"
          control={form.control}
          render={({ field }) => (
            <ProjectSizeSelect value={field.value} onChange={field.onChange} />
          )}
        />
      </SettingsRow>

      <SettingsRow
        title="Comments on previews"
        description="Who can leave feedback on a deployed branch."
      >
        <Controller
          name="commentPermission"
          control={form.control}
          render={({ field }) => (
            <CommentPermissionRadios
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </SettingsRow>

      <SettingsRow title="About">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
          {creator && (
            <>
              <dt className="text-muted-foreground">Created by</dt>
              <dd className="truncate font-medium">{creator}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Created</dt>
          <dd className="font-medium">{formatDate(project.createdAt)}</dd>
          <dt className="text-muted-foreground">Last updated</dt>
          <dd className="font-medium">{formatDateTime(project.updatedAt)}</dd>
        </dl>
      </SettingsRow>

      <SettingsRow
        title="Delete project"
        description="Removes its services, code, deployments, and comments for good."
      >
        <ConfirmByNameDialog
          trigger={
            <Button variant="destructive-outline">Delete project</Button>
          }
          title="Delete project"
          name={project.name}
          placeholder="Project name"
          actionLabel="Delete project"
          isPending={deleteProject.isPending}
          onConfirm={onConfirmDelete}
        />
      </SettingsRow>

      <UnsavedChangesBar
        isVisible={isDirty}
        title="Unsaved changes"
        description="Save them to update the project."
      >
        <Button variant="ghost" onClick={() => form.reset()}>
          Discard
        </Button>
        <Button onClick={() => void save()} disabled={isSaving}>
          {isSaving ? "Saving…" : "Save changes"}
        </Button>
      </UnsavedChangesBar>
    </div>
  )
}
