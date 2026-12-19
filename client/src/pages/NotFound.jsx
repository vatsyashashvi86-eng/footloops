import { Empty } from '../components/ui';

export default function NotFound() {
  return (
    <div className="container-x py-20">
      <Empty title="Page not found" text="This page took a wrong turn. Let's get you back on track." action="Back to the shop" />
    </div>
  );
}
