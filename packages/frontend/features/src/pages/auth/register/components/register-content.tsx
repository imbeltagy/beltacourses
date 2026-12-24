"use client";

import { useState } from "react";
import type { SignUpRole } from "../constants";
import { RegisterAcademy } from "./register-academy";
import { RegisterForm } from "./register-form";
import { RoleChoice } from "./role-choice";

export function RegisterContent({
  role,
  redirectTo,
}: {
  role: SignUpRole | undefined;
  redirectTo: string | undefined;
}) {
  const [lastRole, setLastRole] = useState(role);

  if (role && role !== lastRole) setLastRole(role);

  return (
    <div className="max-w-full">
      {!role && <RoleChoice redirectTo={redirectTo} />}

      {/* Hidden rather than unmounted, so choosing the same role again finds what was typed. */}
      {lastRole && (
        <div hidden={!role}>
          {lastRole === "academy" ? (
            <RegisterAcademy redirectTo={redirectTo} />
          ) : (
            <RegisterForm
              key={lastRole}
              role={lastRole}
              redirectTo={redirectTo}
            />
          )}
        </div>
      )}
    </div>
  );
}
