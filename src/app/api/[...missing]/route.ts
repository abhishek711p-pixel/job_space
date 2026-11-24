import { NextResponse } from "next/server";

// Unknown API paths answer 404 JSON instead of falling through to the page redirect.
function missing() {
  return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
}

export { missing as GET, missing as POST, missing as PUT, missing as PATCH, missing as DELETE };
