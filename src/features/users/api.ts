"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import type { CreateUserDto, UpdateUserDto, UserResponse } from "@/types/api";

export function listUsers(): Promise<UserResponse[]> {
  return apiRequest<UserResponse[]>("/users", { method: "GET" });
}

export function createUser(dto: CreateUserDto): Promise<UserResponse> {
  return apiRequest<UserResponse>("/users", {
    method: "POST",
    body: dto,
  });
}

export function updateUser(
  id: string,
  dto: UpdateUserDto,
): Promise<UserResponse> {
  return apiRequest<UserResponse>(`/users/${id}`, {
    method: "PATCH",
    body: dto,
  });
}

export const userKeys = {
  all: ["users"] as const,
};

export function useUsers(enabled = true) {
  return useQuery({
    queryKey: userKeys.all,
    queryFn: listUsers,
    enabled,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateUserDto) => createUser(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateUserDto }) =>
      updateUser(id, dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}
