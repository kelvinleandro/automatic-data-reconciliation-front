"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useCreateUser, useUpdateUser } from "@/features/users/api";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserFormValues,
  type UpdateUserFormValues,
} from "@/features/users/schemas";
import { ApiError } from "@/lib/api-client";
import type { UserResponse } from "@/types/api";

interface UserFormDialogProps {
  open: boolean;
  onClose: () => void;
  editingUser: UserResponse | null;
}

const INPUT_CLASS =
  "flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

function CreateUserForm({ onClose }: { onClose: () => void }) {
  const createMutation = useCreateUser();
  const [submitError, setSubmitError] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "ANALYST",
    },
  });

  async function onSubmit(values: CreateUserFormValues) {
    setSubmitError(null);
    try {
      await createMutation.mutateAsync(values);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 409) {
        setError("email", {
          message: err.message || "A user with this email already exists.",
        });
      } else {
        setSubmitError(err);
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {submitError ? <ErrorBanner error={submitError} /> : null}

      <div className="space-y-1.5">
        <label htmlFor="user-name" className="text-sm font-medium">
          Full Name *
        </label>
        <input
          id="user-name"
          placeholder="Jane Analyst"
          aria-invalid={!!errors.name}
          className={INPUT_CLASS}
          {...register("name")}
        />
        {errors.name && (
          <p className="text-xs text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="user-email" className="text-sm font-medium">
          Email *
        </label>
        <input
          id="user-email"
          type="email"
          placeholder="jane@company.com"
          aria-invalid={!!errors.email}
          className={INPUT_CLASS}
          {...register("email")}
        />
        {errors.email && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="user-password" className="text-sm font-medium">
          Password (8–128 characters) *
        </label>
        <input
          id="user-password"
          type="password"
          aria-invalid={!!errors.password}
          className={INPUT_CLASS}
          {...register("password")}
        />
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="user-role" className="text-sm font-medium">
          Role *
        </label>
        <select id="user-role" className={INPUT_CLASS} {...register("role")}>
          <option value="ADMIN">ADMIN</option>
          <option value="ANALYST">ANALYST</option>
          <option value="VIEWER">VIEWER</option>
        </select>
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-border">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Creating...
            </>
          ) : (
            "Create User"
          )}
        </Button>
      </div>
    </form>
  );
}

function EditUserForm({
  user,
  onClose,
}: {
  user: UserResponse;
  onClose: () => void;
}) {
  const updateMutation = useUpdateUser();
  const [submitError, setSubmitError] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      name: user.name,
      role: user.role,
      isActive: user.isActive,
      password: "",
    },
  });

  useEffect(() => {
    reset({
      name: user.name,
      role: user.role,
      isActive: user.isActive,
      password: "",
    });
  }, [reset, user]);

  async function onSubmit(values: UpdateUserFormValues) {
    setSubmitError(null);
    try {
      await updateMutation.mutateAsync({
        id: user.id,
        dto: {
          name: values.name,
          role: values.role,
          isActive: values.isActive,
          ...(values.password ? { password: values.password } : {}),
        },
      });
      onClose();
    } catch (err) {
      setSubmitError(err);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {submitError ? <ErrorBanner error={submitError} /> : null}

      <div className="space-y-1">
        <span className="text-xs text-muted-foreground">Email</span>
        <p className="text-sm font-mono text-foreground">{user.email}</p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="edit-user-name" className="text-sm font-medium">
          Full Name *
        </label>
        <input
          id="edit-user-name"
          aria-invalid={!!errors.name}
          className={INPUT_CLASS}
          {...register("name")}
        />
        {errors.name && (
          <p className="text-xs text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="edit-user-role" className="text-sm font-medium">
          Role *
        </label>
        <select
          id="edit-user-role"
          className={INPUT_CLASS}
          {...register("role")}
        >
          <option value="ADMIN">ADMIN</option>
          <option value="ANALYST">ANALYST</option>
          <option value="VIEWER">VIEWER</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <input
          id="edit-user-isActive"
          type="checkbox"
          className="size-4 rounded border-input accent-primary"
          {...register("isActive")}
        />
        <label htmlFor="edit-user-isActive" className="text-sm font-medium">
          Active account
        </label>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="edit-user-password" className="text-sm font-medium">
          Reset Password (optional, 8–128 chars)
        </label>
        <input
          id="edit-user-password"
          type="password"
          placeholder="Leave blank to keep current password"
          aria-invalid={!!errors.password}
          className={INPUT_CLASS}
          {...register("password")}
        />
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-border">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Changes"
          )}
        </Button>
      </div>
    </form>
  );
}

export function UserFormDialog({
  open,
  onClose,
  editingUser,
}: UserFormDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingUser ? "Edit User" : "New User"}
      description={
        editingUser
          ? "Update user profile, role, account status, or reset password."
          : "Provision a new internal user account with RBAC permissions."
      }
      size="md"
    >
      {editingUser ? (
        <EditUserForm user={editingUser} onClose={onClose} />
      ) : (
        <CreateUserForm onClose={onClose} />
      )}
    </Modal>
  );
}
