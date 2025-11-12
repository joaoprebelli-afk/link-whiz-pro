-- Add gender field to profiles table
ALTER TABLE public.profiles 
ADD COLUMN gender text DEFAULT null;

-- Add constraint to ensure only valid values
ALTER TABLE public.profiles 
ADD CONSTRAINT check_gender CHECK (gender IN ('M', 'F') OR gender IS NULL);

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.gender IS 'Realtor gender: M (Masculino), F (Feminino), or null (Prefiro não informar). Used to personalize public profile language.';