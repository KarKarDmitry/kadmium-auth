import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { requireAdmin } from "$lib/server/middleware/admin.middleware";
import {
  getRoleById,
  updateRole,
  deleteRole,
} from "$lib/server/services/role.service";
import { updateRoleSchema } from "$lib/server/utils/validators";

export const GET: RequestHandler = async ({ params, locals }) => {
  try {
    await requireAdmin({ locals } as any);

    const role = await getRoleById(params.id);
    if (!role) {
      throw error(404, { message: "Role not found" });
    }

    return json({ success: true, data: role });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};

export const PUT: RequestHandler = async ({ params, request, locals }) => {
  try {
    await requireAdmin({ locals } as any);

    const body = await request.json();
    const result = updateRoleSchema.safeParse(body);

    if (!result.success) {
      throw new Error(result.error.errors[0].message);
    }

    const role = await updateRole(params.id, result.data);

    return json({ success: true, data: role });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
  try {
    await requireAdmin({ locals } as any);

    await deleteRole(params.id);

    return json({ success: true, message: "Role deleted successfully" });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};
