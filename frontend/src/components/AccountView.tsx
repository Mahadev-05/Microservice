import { LogOut, ShieldCheck, User as UserIcon } from "lucide-react";
import type { User } from "../types";

interface AccountViewProps {
  user: User;
  onLogout: () => void;
}

export function AccountView({ user, onLogout }: AccountViewProps) {
  return (
    <div className="panel" style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <UserIcon size={22} />
          <h1 className="section-title">Account Profile</h1>
        </div>
        <button className="btn btn-danger btn-sm" onClick={onLogout}>
          <LogOut size={14} /> Sign out
        </button>
      </div>

      <div className="grid-2">
        <div>
          <div className="field-label">Username</div>
          <div style={{ fontWeight: 600 }}>{user.username}</div>
        </div>
        <div>
          <div className="field-label">Email</div>
          <div style={{ fontWeight: 600 }}>{user.email}</div>
        </div>
        <div>
          <div className="field-label">Role</div>
          <span className="badge active">{user.role}</span>
        </div>
        <div>
          <div className="field-label">Verification</div>
          <span className={`badge ${user.is_verified ? "active" : "PENDING"}`}>
            <ShieldCheck size={13} style={{ marginRight: 4 }} />
            {user.is_verified ? "Verified" : "Unverified"}
          </span>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <div className="field-label">User ID</div>
          <code style={{ fontSize: 13, color: "var(--ink-muted)" }}>{user.id}</code>
        </div>
      </div>
    </div>
  );
}
