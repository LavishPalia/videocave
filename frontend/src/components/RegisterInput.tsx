import { ReactNode } from "react";
import { Control, FieldPath } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { registerFormSchema } from "./RegisterForm";

interface RegisterInputProps {
  placeholder?: string;
  name: FieldPath<z.infer<typeof registerFormSchema>>;
  label: string;
  control: Control<z.infer<typeof registerFormSchema>>;
  type: string;
  trailingIcon?: ReactNode;
}

const RegisterInput = ({
  placeholder,
  name,
  label,
  control,
  type,
  trailingIcon,
}: RegisterInputProps) => {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field: { value, onChange, ...fieldProps } }) => (
        <FormItem className="space-y-1.5">
          <FormLabel className="text-sm font-medium text-foreground">
            {label}
          </FormLabel>
          <FormControl>
            <div className="relative flex items-center">
              <Input
                placeholder={placeholder}
                {...fieldProps}
                value={type === "file" ? undefined : (value ?? "")}
                type={type}
                className={`h-11 px-3.5 text-sm rounded-lg bg-background text-foreground border border-input placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30 focus-visible:border-sky-500 transition-colors ${
                  trailingIcon ? "pr-11" : ""
                }`}
                onChange={
                  type === "file"
                    ? (event) =>
                        onChange(event.target.files && event.target.files[0])
                    : (event) => onChange(event.target.value)
                }
              />
              {trailingIcon && (
                <div className="absolute inset-y-0 flex items-center right-2">
                  {trailingIcon}
                </div>
              )}
            </div>
          </FormControl>
          <FormMessage className="text-xs text-destructive" />
        </FormItem>
      )}
    />
  );
};

export default RegisterInput;
