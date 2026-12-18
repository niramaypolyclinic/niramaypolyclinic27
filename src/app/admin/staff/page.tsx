"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminDeleteDialog } from "@/components/admin/admin-delete-dialog";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const [selectedStaff, setSelectedStaff] = useState<StaffMemberRecord | null>(null);
  const [selectedAudit, setSelectedAudit] = useState<AuditLogRecord | null>(null);
  const [editingStaff, setEditingStaff] = useState<StaffMemberRecord | null>(null);
  const [editStaffForm, setEditStaffForm] = useState({
    fullName: "",
    phone: "",
    role: "STAFF" as StaffRoleType,
    isActive: true,
  });
  const [deletingStaff, setDeletingStaff] = useState<StaffMemberRecord | null>(null);
  const [busyStaff, setBusyStaff] = useState(false);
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
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Email &amp; Phone</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-semibold text-clinic-navy">
                    {m.fullName}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {m.email} • {m.phone}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={m.role}
                      onValueChange={(v: StaffRoleType) =>
                        updateMember(m.id, { role: v })
                      }
                    >
                      <SelectTrigger className="w-28 sm:w-36">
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
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedStaff(m)}
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        Details
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingStaff(m);
                          setEditStaffForm({
                            fullName: m.fullName,
                            phone: m.phone,
                            role: m.role,
                            isActive: m.isActive,
                          });
                        }}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateMember(m.id, { isActive: !m.isActive })
                        }
                      >
                        {m.isActive ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeletingStaff(m)}
                        aria-label={`Delete ${m.fullName}`}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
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
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead className="hidden sm:table-cell">Entity</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead className="hidden md:table-cell">Actor</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.slice(0, 20).map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <Badge variant="outline">{log.action}</Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-xs font-mono">
                    {log.entityType}
                  </TableCell>
                  <TableCell className="text-xs">{log.summary}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {log.actorName} ({log.actorRole})
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedAudit(log)}
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      Details
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AdminDetailsDialog
        open={Boolean(selectedStaff)}
        onOpenChange={(open) => !open && setSelectedStaff(null)}
        title={selectedStaff?.fullName ?? "Staff Details"}
        subtitle={`${selectedStaff?.role ?? ""} • ${selectedStaff?.departmentName ?? ""}`}
        badges={
          selectedStaff
            ? [
                { label: selectedStaff.role, variant: "outline" },
                { label: selectedStaff.isActive ? "Active" : "Disabled", variant: selectedStaff.isActive ? "default" : "secondary" },
              ]
            : []
        }
        fields={
          selectedStaff
            ? [
                { label: "Full Name", value: selectedStaff.fullName },
                { label: "Email Address", value: selectedStaff.email },
                { label: "Phone Number", value: selectedStaff.phone },
                { label: "Department", value: selectedStaff.departmentName },
                {
                  label: "Created At",
                  value: new Date(selectedStaff.createdAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  }),
                  fullWidth: true,
                },
              ]
            : []
        }
      />

      <AdminDetailsDialog
        open={Boolean(selectedAudit)}
        onOpenChange={(open) => !open && setSelectedAudit(null)}
        title={`Audit Event — ${selectedAudit?.action ?? ""}`}
        subtitle={`Entity: ${selectedAudit?.entityType ?? ""}`}
        badges={
          selectedAudit
            ? [
                { label: selectedAudit.action, variant: "outline" },
                { label: selectedAudit.actorRole, variant: "secondary" },
              ]
            : []
        }
        fields={
          selectedAudit
            ? [
                { label: "Actor Name", value: selectedAudit.actorName },
                { label: "Actor Role", value: selectedAudit.actorRole },
                { label: "Entity Type", value: selectedAudit.entityType },
                { label: "Entity ID", value: selectedAudit.entityId },
                {
                  label: "Timestamp (IST)",
                  value: new Date(selectedAudit.createdAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  }),
                  fullWidth: true,
                },
                { label: "Summary", value: selectedAudit.summary, fullWidth: true },
              ]
            : []
        }
      />

      <Dialog open={Boolean(editingStaff)} onOpenChange={(open) => !open && setEditingStaff(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">Edit Staff Account</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingStaff) return;
              setBusyStaff(true);
              const res = await fetch("/api/admin/staff", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id: editingStaff.id,
                  fullName: editStaffForm.fullName,
                  phone: editStaffForm.phone,
                  role: editStaffForm.role,
                  isActive: editStaffForm.isActive,
                }),
              });
              const data = await res.json();
              setBusyStaff(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update staff account.");
                return;
              }
              toast.success(`Updated ${editStaffForm.fullName}.`);
              setEditingStaff(null);
              await refresh();
            }}
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                required
                value={editStaffForm.fullName}
                onChange={(e) => setEditStaffForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>10-Digit Mobile</Label>
              <Input
                required
                value={editStaffForm.phone}
                onChange={(e) => setEditStaffForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Portal Role</Label>
              <Select
                value={editStaffForm.role}
                onValueChange={(v) => setEditStaffForm((p) => ({ ...p, role: v as StaffRoleType }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">ADMIN</SelectItem>
                  <SelectItem value="STAFF">STAFF</SelectItem>
                  <SelectItem value="DOCTOR">DOCTOR</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingStaff(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busyStaff}>
                {busyStaff ? "Saving..." : "Save Staff"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminDeleteDialog
        open={Boolean(deletingStaff)}
        onOpenChange={(open) => !open && setDeletingStaff(null)}
        title="Delete Staff Account"
        itemName={
          deletingStaff ? `${deletingStaff.fullName} (${deletingStaff.email})` : undefined
        }
        description="Removes portal login access for this staff user (cannot delete self or the last active Admin)."
        deleting={busyStaff}
        onConfirm={async () => {
          if (!deletingStaff) return;
          setBusyStaff(true);
          const res = await fetch(
            `/api/admin/staff?id=${encodeURIComponent(deletingStaff.id)}`,
            { method: "DELETE" }
          );
          const data = await res.json();
          setBusyStaff(false);
          if (!res.ok) {
            toast.error(data.error || "Unable to delete staff account.");
            return;
          }
          toast.success(`Deleted staff account ${deletingStaff.fullName}.`);
          setDeletingStaff(null);
          await refresh();
        }}
      />
    </div>
  );
}
