import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { requireAdmin } from "$lib/server/middleware/admin.middleware";
import {
  createUser,
  getAllUsers,
  getUserById,
  deleteUser,
} from "$lib/server/services/user.service";
import { createUserSchema } from "$lib/server/utils/validators";

export const POST: RequestHandler = async ({ request, locals }) => {
  try {
    await requireAdmin({ locals } as any);

    const body = await request.json();
    const result = createUserSchema.safeParse(body);

    if (!result.success) {
      throw new Error(result.error.errors[0].message);
    }

    const user = await createUser(result.data);

    return json({ success: true, data: user }, { status: 201 });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};

export const GET: RequestHandler = async ({ url, locals }) => {
  try {
    await requireAdmin({ locals } as any);

    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "50");
    const search = url.searchParams.get("search") || undefined;
    const isActive = url.searchParams.get("is_active");

    const result = await getAllUsers({
      page,
      limit,
      search,
      isActive:
        isActive === "true" ? true : isActive === "false" ? false : undefined,
    });

    return json({
      success: true,
      data: result.data,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        pages: result.pages,
      },
    });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};
