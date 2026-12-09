import { useId } from "react";
import { fieldClass } from "./tokens";

/** Input con etiqueta flotante (estilo Apple ID). `trailing`: botón a la derecha (ej. ver contraseña). */
export default function Field({ label, error, trailing, ...props }) {
  const id = useId();
  return (
    <div>
      <div className="relative">
        <input
          id={id}
          placeholder=" "
          aria-invalid={!!error}
          className={`peer ${fieldClass(error, `pl-4 ${trailing ? "pr-12" : "pr-4"} pt-6 pb-2`)}`}
          {...props}
        />
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] text-gray-500 transition-all duration-200 ease-out peer-focus:top-[15px] peer-focus:text-[11px] peer-focus:text-[#DC569D] peer-[:not(:placeholder-shown)]:top-[15px] peer-[:not(:placeholder-shown)]:text-[11px]"
        >
          {label}
        </label>
        {trailing && <div className="absolute right-3 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
      {error && <p className="text-red-400 text-xs mt-1.5 ml-1 ui-fade">{error}</p>}
    </div>
  );
}
