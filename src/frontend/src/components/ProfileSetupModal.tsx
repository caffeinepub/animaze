import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useSaveProfile } from "../hooks/useQueries";

interface ProfileSetupModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileSetupModal({ open, onClose }: ProfileSetupModalProps) {
  const [name, setName] = useState("");
  const { mutateAsync: saveProfile, isPending } = useSaveProfile();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await saveProfile({ name: name.trim() });
      toast.success("Profile saved!");
      onClose();
    } catch {
      toast.error("Failed to save profile");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="bg-card border-border"
        data-ocid="profile.dialog"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-primary">
            Set Your Display Name
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Choose a name that will appear on your comments.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label htmlFor="display-name" className="text-foreground">
              Display Name
            </Label>
            <Input
              id="display-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your anime name..."
              className="bg-secondary border-border text-foreground"
              data-ocid="profile.input"
            />
          </div>
          <Button
            type="submit"
            disabled={isPending || !name.trim()}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
            data-ocid="profile.submit_button"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : null}
            Save Name
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
