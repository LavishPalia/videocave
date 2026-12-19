import { ReactNode } from "react";
import { Control, Path, FieldValues } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

interface LoginInputProps<T extends FieldValues> {
  placeholder?: string;
  name: Path<T>;
  label: string;
  labelAction?: ReactNode;
  control: Control<T>;
  type: string;
  trailingIcon?: ReactNode;
}

const LoginInput = <T extends FieldValues>({
  placeholder,
  name,
  label,
  labelAction,
  control,
  type,
  trailingIcon,
}: LoginInputProps<T>) => {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field: { value, onChange, ...fieldProps } }) => (
        <FormItem className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <FormLabel className="text-sm font-medium text-foreground">
              {label}
            </FormLabel>
            {labelAction}
          </div>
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

export default LoginInput;
