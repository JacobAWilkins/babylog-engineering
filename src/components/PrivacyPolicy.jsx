/**
 * Privacy Policy Component
 * 
 * Displays the full Privacy Policy document
 */

export default function PrivacyPolicy() {
  return (
    <div className="legal-document">
      <h1>Privacy Policy</h1>
      <p className="last-updated">Last Updated: February 1, 2026</p>

      <section>
        <h2>1. Introduction</h2>
        <p>
          BabyLog ("we," "us," "our," or "Company") is committed to protecting your privacy. This Privacy Policy explains how
          we collect, use, disclose, and safeguard your information when you use our mobile application and website (the "Service").
        </p>
      </section>

      <section>
        <h2>2. Information We Collect</h2>
        <p>We may collect information about you in a variety of ways. The information we may collect on the Site includes:</p>

        <h3>Personal Data</h3>
        <ul>
          <li><strong>Account Information:</strong> Email address, password (hashed), name, and profile picture</li>
          <li><strong>Baby Information:</strong> Baby's name, birth date, profile photo, and health records</li>
          <li><strong>Activity Data:</strong> Feeding logs, sleep records, diaper changes, temperature readings, weight measurements</li>
          <li><strong>Health Data:</strong> Medications, allergies, medical conditions, symptoms, vaccine records</li>
          <li><strong>Diagnostic Data:</strong> Device information, IP address, browser type, usage patterns (for error reporting)</li>
        </ul>

        <h3>Passive Collection</h3>
        <ul>
          <li>Device information (type, OS, browser)</li>
          <li>Usage analytics (features accessed, time spent)</li>
          <li>Error logs and crash reports</li>
          <li>Cookies and similar tracking technologies</li>
        </ul>
      </section>

      <section>
        <h2>3. Use of Your Information</h2>
        <p>Having accurate information about you permits us to provide you with a smooth, efficient, and customized experience.
          Specifically, we may use information collected about you via the Service to:</p>
        <ul>
          <li>Create and manage your user account</li>
          <li>Process your transactions and provide Services</li>
          <li>Generate data analytics to improve the Service</li>
          <li>Monitor and analyze trends, usage, and activities</li>
          <li>Send you administrative emails and support communications</li>
          <li>Respond to your inquiries and customer service requests</li>
          <li>Prevent fraudulent transactions and other illegal activities</li>
          <li>Personalize and improve the Service</li>
          <li>Comply with legal obligations</li>
        </ul>
      </section>

      <section>
        <h2>4. Disclosure of Your Information</h2>
        <p>We may share your information in the following situations:</p>
        <ul>
          <li><strong>By Law or to Protect Rights:</strong> If required by law or if in good faith we believe disclosure is necessary
            to protect your rights, our rights, or the rights of others</li>
          <li><strong>Third-Party Service Providers:</strong> We may share your information with vendors and service providers who assist
            us in operating our website and conducting business (e.g., Supabase for data storage, Vercel for hosting)</li>
          <li><strong>Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets, your information may be
            transferred as part of that transaction</li>
          <li><strong>With Your Consent:</strong> We may disclose your information with your explicit consent for specific purposes</li>
          <li><strong>Aggregated Data:</strong> We may share aggregated, anonymized data that cannot identify you</li>
        </ul>
      </section>

      <section>
        <h2>5. Security of Your Information</h2>
        <p>
          We use administrative, technical, and physical security measures to protect your personal information. While we strive to
          use commercially acceptable means to protect your personal information, we cannot guarantee its absolute security. Your
          privacy and security are important to us, but no method of transmission over the Internet or electronic storage is 100% secure.
        </p>
      </section>

      <section>
        <h2>6. Contact Us</h2>
        <p>
          We do not retain information for longer than necessary. You may request deletion of your account and associated data at any time.
        </p>
      </section>

      <section>
        <h2>7. GDPR Compliance (EU Users)</h2>
        <p>If you are located in the EU, you have the following rights under GDPR:</p>
        <ul>
          <li><strong>Right of Access:</strong> You can request a copy of your personal data</li>
          <li><strong>Right to Rectification:</strong> You can correct inaccurate data</li>
          <li><strong>Right to Erasure:</strong> You can request deletion of your data ("right to be forgotten")</li>
          <li><strong>Right to Restrict Processing:</strong> You can limit how we use your data</li>
          <li><strong>Right to Data Portability:</strong> You can receive your data in a portable format</li>
          <li><strong>Right to Object:</strong> You can object to certain processing activities</li>
        </ul>
        <p>To exercise any of these rights, contact us at privacy@babylog.app</p>
      </section>

      <section>
        <h2>8. Children's Privacy</h2>
        <p>
          BabyLog is not intended for children under 13. We do not knowingly collect personal information from children under 13.
          If we learn that we have collected personal information from a child under 13 without parental consent, we will delete such
          information immediately. If you believe we have collected information from a child under 13, please contact us immediately.
        </p>
      </section>

      <section>
        <h2>9. Third-Party Services</h2>
        <p>
          Our Service may contain links to third-party websites and services. We are not responsible for the privacy practices of
          these third parties. Please review their privacy policies before providing any personal information.
        </p>
        <p><strong>Third-party services we use:</strong></p>
        <ul>
          <li><strong>Supabase:</strong> Database and authentication provider (see Supabase Privacy Policy)</li>
          <li><strong>Vercel:</strong> Hosting provider (see Vercel Privacy Policy)</li>
          <li><strong>Google OAuth:</strong> Authentication service (see Google Privacy Policy)</li>
        </ul>
      </section>

      <section>
        <h2>10. Policy Changes</h2>
        <p>
          We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or
          other factors. We will notify you of any material changes by updating the "Last Updated" date of this Privacy Policy. Your
          continued use of the Service following the posting of revised Privacy Policy means that you accept and agree to the changes.
        </p>
      </section>

      <section>
        <h2>11. California Privacy Rights (CCPA)</h2>
        <p>
          If you are a California resident, you have the right to know what personal information is collected, used, and shared.
          You have the right to delete personal information collected from you, and the right to opt-out of the sale of your personal information.
        </p>
      </section>

      <section>
        <h2>12. Contact Information</h2>
        <p>
          If you have questions about this Privacy Policy, please contact us at:
        </p>
        <p>
          Email: privacy@babylog.app<br />
          For GDPR/EU Privacy Concerns: privacy@babylog.app
        </p>
      </section>
    </div>
  )
}
