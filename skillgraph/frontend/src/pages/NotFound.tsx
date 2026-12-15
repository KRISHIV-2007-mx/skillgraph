import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
      <p className="text-sm font-semibold text-[#E9B44C]">404</p>
      <h1 className="text-3xl font-bold text-white">Page not found</h1>
      <p className="text-sm text-[#9A9AA5] max-w-md">
        The SkillGraph view you requested doesn&apos;t exist. Return to your dashboard to continue.
      </p>
      <Link to="/dashboard">
        <Button>Back to Dashboard</Button>
      </Link>
    </div>
  );
}
