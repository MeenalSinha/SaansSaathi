"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { CreateRoomRequest, RoomProfileDomain, RoomType } from "@/lib/api/types";
import { Home, Plus, Trash2 } from "lucide-react";

interface SavedRoomsProps {
  rooms: RoomProfileDomain[];
  onCreateRoom: (data: CreateRoomRequest) => Promise<void>;
  onDeleteRoom: (roomId: string) => Promise<void>;
  loading?: boolean;
}

export function SavedRooms({ rooms, onCreateRoom, onDeleteRoom, loading }: SavedRoomsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [roomType, setRoomType] = useState<RoomType>("bedroom");
  const [lengthM, setLengthM] = useState<number>(4.0);
  const [widthM, setWidthM] = useState<number>(3.5);
  const [heightM, setHeightM] = useState<number>(2.8);
  const [targetAch, setTargetAch] = useState<number>(5.0);
  const [purifierCadr, setPurifierCadr] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreateRoom({
        name,
        room_type: roomType,
        length_m: lengthM,
        width_m: widthM,
        height_m: heightM,
        target_ach: targetAch,
        purifier_cadr_cmh: purifierCadr.trim() ? parseFloat(purifierCadr) : undefined,
        notes: notes.trim() || undefined,
      });
      setIsModalOpen(false);
      setName("");
      setNotes("");
      setPurifierCadr("");
    } finally {
      setSubmitting(false);
    }
  };

  const getAdequacyBadge = (adequacy: string, effectiveAch: number | null | undefined) => {
    switch (adequacy) {
      case "adequate":
        return <Badge tone="success">Adequate ({effectiveAch} ACH)</Badge>;
      case "marginal":
        return <Badge tone="warning">Marginal ({effectiveAch} ACH)</Badge>;
      case "undersized":
        return <Badge tone="danger">Undersized ({effectiveAch} ACH)</Badge>;
      default:
        return <Badge tone="neutral">No Purifier Assigned</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Household Rooms & Purifiers</h3>
          <p className="text-sm text-muted">
            Manage your rooms and verify whether your air purifiers provide adequate coverage.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          Add Room
        </Button>
      </div>

      {rooms.length === 0 ? (
        <Card className="p-8 text-center border-dashed">
          <Home className="w-10 h-10 text-muted mx-auto mb-3 opacity-60" />
          <h4 className="text-sm font-semibold text-foreground">No rooms registered yet</h4>
          <p className="text-xs text-muted max-w-sm mx-auto mt-1 mb-4">
            Add bedroom, living room or children&apos;s room dimensions to get personalized clean
            air turnover calculations.
          </p>
          <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(true)}>
            Add First Room
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((room) => (
            <Card key={room.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h4 className="font-semibold text-foreground">{room.name}</h4>
                    <span className="text-xs text-muted capitalize">
                      {room.room_type.replace("_", " ")}
                    </span>
                  </div>
                  {getAdequacyBadge(room.adequacy, room.effective_ach)}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs py-3 border-y border-border my-3">
                  <div>
                    <span className="text-muted block">Dimensions</span>
                    <span className="font-medium text-foreground">
                      {room.length_m}m × {room.width_m}m × {room.height_m}m
                    </span>
                  </div>
                  <div>
                    <span className="text-muted block">Volume</span>
                    <span className="font-medium text-foreground">{room.volume_m3} m³</span>
                  </div>
                  <div>
                    <span className="text-muted block">Required CADR</span>
                    <span className="font-medium text-primary">
                      {room.recommended_cadr_cmh} m³/h
                    </span>
                  </div>
                  <div>
                    <span className="text-muted block">Purifier CADR</span>
                    <span className="font-medium text-foreground">
                      {room.purifier_cadr_cmh ? `${room.purifier_cadr_cmh} m³/h` : "None"}
                    </span>
                  </div>
                </div>

                {room.notes && (
                  <p className="text-xs text-muted italic mb-3">&ldquo;{room.notes}&rdquo;</p>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-danger hover:bg-danger/10"
                  onClick={() => onDeleteRoom(room.id)}
                  aria-label={`Delete ${room.name}`}
                  disabled={loading}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add Room Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent
          title="Add Room Profile"
          description="Specify room dimensions to calculate required CADR."
        >
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">Room Name</label>
              <Input
                required
                placeholder="e.g. Master Bedroom"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">Room Type</label>
              <Select value={roomType} onChange={(e) => setRoomType(e.target.value as RoomType)}>
                <option value="bedroom">Bedroom</option>
                <option value="living_room">Living Room</option>
                <option value="children_room">Children&apos;s Room</option>
                <option value="kitchen">Kitchen</option>
                <option value="home_office">Home Office</option>
                <option value="other">Other</option>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">Length (m)</label>
                <Input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={lengthM}
                  onChange={(e) => setLengthM(parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">Width (m)</label>
                <Input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={widthM}
                  onChange={(e) => setWidthM(parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">Height (m)</label>
                <Input
                  type="number"
                  step="0.1"
                  min="1"
                  value={heightM}
                  onChange={(e) => setHeightM(parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">Target ACH</label>
                <Input
                  type="number"
                  step="0.5"
                  min="1"
                  max="10"
                  value={targetAch}
                  onChange={(e) => setTargetAch(parseFloat(e.target.value) || 5.0)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Purifier CADR (m³/h)
                </label>
                <Input
                  type="number"
                  placeholder="Optional"
                  value={purifierCadr}
                  onChange={(e) => setPurifierCadr(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">Notes</label>
              <Input
                placeholder="e.g. Has south-facing balcony door"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsModalOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? "Saving..." : "Save Room"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
