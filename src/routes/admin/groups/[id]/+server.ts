import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { requireAdmin } from "$lib/server/middleware/admin.middleware";
import {
  getGroupById,
  updateGroup,
  deleteGroup,
} from "$lib/server/services/group.service";
import { updateGroupSchema } from "$lib/server/utils/validators";

export const GET: RequestHandler = async ({ params, locals }) => {
  try {
    await requireAdmin({ locals } as any);

    const group = await getGroupById(params.id);
    if (!group) {
      throw error(404, { message: "Group not found" });
    }

    return json({ success: true, data: group });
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
    const result = updateGroupSchema.safeParse(body);

    if (!result.success) {
      throw new Error(result.error.errors[0].message);
    }

    const group = await updateGroup(params.id, result.data);

    return json({ success: true, data: group });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
  try {
    await requireAdmin({ locals } as any);

    await deleteGroup(params.id);

    return json({ success: true, message: "Group deleted successfully" });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};
