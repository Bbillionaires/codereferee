import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM = process.env.EMAIL_FROM ?? "CodeReferee <updates@codereferee.dev>";

export async function sendEmail(to: string, subject: string, body: string) {
  if (!resend) {
    // No provider key configured yet — log instead of failing so the rest
    // of the app (and local dev) works before real credentials exist.
    console.log(`[email:stub] to=${to} subject="${subject}"\n${body}`);
    return { stubbed: true };
  }

  return resend.emails.send({
    from: FROM,
    to,
    subject,
    text: body,
  });
}
