import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { FcGoogle } from 'react-icons/fc';
import toast from 'react-hot-toast';

interface LoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LoginDialog({ open, onOpenChange }: LoginDialogProps) {
  const { signInWithGoogle, signInWithX } = useAuth();
  const signIn = async (provider: 'google' | 'x') => {
    try {
      if (provider === 'google') await signInWithGoogle();
      else await signInWithX();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not sign in with ${provider === 'x' ? 'X' : 'Google'}.`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Login Required</DialogTitle>
          <DialogDescription>
            You need to be logged in to vote on prompts. Please sign in to continue.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="outline" onClick={() => void signIn('google')} className="flex items-center gap-2">
            Continue with Google <FcGoogle className="w-5 h-5" />
          </Button>
          <Button onClick={() => void signIn('x')} className="flex items-center gap-2">
            Continue with X <span aria-hidden="true">𝕏</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
