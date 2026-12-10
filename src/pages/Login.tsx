import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { FcGoogle } from 'react-icons/fc';
import toast from 'react-hot-toast';

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signInWithGoogle, signInWithX } = useAuth();
  const returnTo = (location.state as { from?: string } | null)?.from || '/';

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      navigate(returnTo, { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sign in with Google.');
    }
  };

  const handleXSignIn = async () => {
    try {
      await signInWithX();
      navigate(returnTo, { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sign in with X.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
      <Card className="w-[350px]">
        <CardHeader>
          <CardTitle>Welcome Back</CardTitle>
          <CardDescription>Sign in to access your prompts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Button onClick={handleGoogleSignIn} className="w-full flex items-center justify-center gap-2" variant="outline">
              Continue with Google <FcGoogle className="w-5 h-5" />
            </Button>
            <Button onClick={handleXSignIn} className="w-full flex items-center justify-center gap-2" variant="outline">
              Continue with X <span aria-hidden="true" className="text-base leading-none">𝕏</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
