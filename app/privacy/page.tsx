export const metadata = { title: 'Privacy Policy' };

export default function Privacy() {
  return (
    <article className="max-w-prose mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
      <p>Last updated: November 2026</p>
      <p className="mt-4">Welcome to Digital E-Book Library. Your privacy is important to us. This Privacy Policy explains what information we collect and how we use it.</p>

      <h2 className="text-xl font-bold mt-6 mb-2">1. Information We Collect</h2>
      <ul className="list-disc pl-5 space-y-1">
        <li>Your name and email address, when you sign up or contact us</li>
        <li>Messages you send us through the Contact Us form</li>
        <li>Your reading history and book requests</li>
      </ul>

      <h2 className="text-xl font-bold mt-6 mb-2">2. How We Use Your Information</h2>
      <ul className="list-disc pl-5 space-y-1">
        <li>To provide you access to books</li>
        <li>To reply to your messages</li>
        <li>To improve our website</li>
      </ul>
      <p>We do not sell your personal information to anyone.</p>

      <h2 className="text-xl font-bold mt-6 mb-2">3. Cookies</h2>
      <p>Our website may use cookies to keep you logged in and remember your preferences.</p>

      <h2 className="text-xl font-bold mt-6 mb-2">4. Third-Party Services</h2>
      <p>We use Supabase to safely store your account and messages. Your data is stored securely.</p>

      <h2 className="text-xl font-bold mt-6 mb-2">5. Contact Us</h2>
      <p>If you have any questions, contact us:</p>
      <p><strong>Name:</strong> Varsha Jha</p>
      <p><strong>Email:</strong> varshajha9671@gmail.com</p>
    </article>
  );
}