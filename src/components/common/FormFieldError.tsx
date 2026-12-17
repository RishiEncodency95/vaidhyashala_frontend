export default function FormFieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="mt-1.5 text-[13px] font-medium text-red-700">{message}</p> : null;
}
