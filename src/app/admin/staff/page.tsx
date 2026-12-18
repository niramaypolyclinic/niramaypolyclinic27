"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  AuditLogRecord,
  StaffMemberRecord,
  StaffRoleType,
} from "@/types/operations";

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffMemberRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    role: "STAFF" as StaffRoleType,
    departmentName: "Pharmacy & Reception",
  });

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/staff", { cache: "no-store" });
    const data = await res.json();
    setStaff(data.staff ?? []);
    setAuditLogs(data.auditLogs ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/staff", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setStaff(data.staff ?? []);
        setAuditLogs(data.auditLogs ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Unable to add staff member.");
      return;
    }
    toast.success(`Added ${data.member.fullName} (${data.member.role}).`);
    setForm({
      fullName: "",
      email: "",
      phone: "",
      role: "STAFF",
      departmentName: "Pharmacy & Reception",
    });
    await refresh();
  };

  const updateMember = async (
    id: string,
    updates: { role?: StaffRoleType; isActive?: boolean }
  ) => {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updates }),
    });
    if (res.ok) {
      toast.success("Staff permissions updated.");
      await refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Staff, Roles & Audit Logs
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage clinic administrators, pharmacists/staff, and doctor portal
          accounts, and inspect system audit trails.
        </p>
      </div>

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-clinic-navy">
            <Plus className="h-4 w-4 text-primary" />
            Add Staff Account
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-5">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                required
                value={form.fullName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, fullName: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm((p) => ({ ...p, email: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label>10-Digit Phone</Label>
              <Input
                required
                value={form.phone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, phone: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Role</Label>
              <Select
                value={form.role}
                onValueChange={(v: StaffRoleType) =>
                  setForm((p) => ({ ...p, role: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">ADMIN</SelectItem>
                  <SelectItem value="STAFF">STAFF (Pharmacist)</SelectItem>
                  <SelectItem value="DOCTOR">DOCTOR</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full">
                Add Staff
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="text-base text-clinic-navy">
            Staff Directory & Role Controls
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email & Phone</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-semibold text-clinic-navy">
                    {m.fullName}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {m.email} • {m.phone}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={m.role}
                      onValueChange={(v: StaffRoleType) =>
                        updateMember(m.id, { role: v })
                      }
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ADMIN">ADMIN</SelectItem>
                        <SelectItem value="STAFF">STAFF</SelectItem>
                        <SelectItem value="DOCTOR">DOCTOR</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Badge variant={m.isActive ? "default" : "secondary"}>
                      {m.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateMember(m.id, { isActive: !m.isActive })
                      }
                    >
                      {m.isActive ? "Disable" : "Enable"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="text-base text-clinic-navy">
            System Audit Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead>Actor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.slice(0, 20).map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <Badge variant="outline">{log.action}</Badge>
                  </TableCell>
                  <TableCell className="text-xs font-mono">
                    {log.entityType}
                  </TableCell>
                  <TableCell className="text-xs">{log.summary}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {log.actorName} ({log.actorRole})
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
