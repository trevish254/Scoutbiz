import { redirect } from 'next/navigation';

// The supplied Scout screens are pixel-complete HTML exports. Keep those
// documents and their bundled image paths intact as the source of truth.
export default function ScoutPage() {
  redirect('/scout-ui/scout_home/code.html');
}
