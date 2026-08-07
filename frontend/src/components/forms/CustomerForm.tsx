import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import type { Customer } from '@/types'
import toast from 'react-hot-toast'

const schema = z.object({
  name:     z.string().min(1, 'Nama wajib diisi'),
  email:    z.string().email('Format email tidak valid').optional().or(z.literal('')),
  phone:    z.string().optional(),
  whatsapp: z.string().optional(),
  address:  z.string().optional(),
  notes:    z.string().optional(),
  password: z.string().min(6, 'Password minimal 6 karakter').optional().or(z.literal('')),
  status:   z.enum(['active', 'inactive']),
})

type FormData = z.infer<typeof schema>

interface CustomerFormProps {
  customer?: Customer | null
  onSuccess: () => void
}

export function CustomerForm({ customer, onSuccess }: CustomerFormProps) {
  const isEdit = !!customer

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: customer
      ? {
          name:     customer.name,
          email:    customer.email || '',
          phone:    customer.phone || '',
          whatsapp: customer.whatsapp || '',
          address:  customer.address || '',
          notes:    customer.notes || '',
          status:   customer.status,
        }
      : { status: 'active' as const },
  })

  const onSubmit = async (data: FormData) => {
    // Remove empty password
    if (!data.password) delete data.password
    if (!data.email) delete data.email

    try {
      if (isEdit) {
        await api.put(`/customers/${customer!.id}`, data)
        toast.success('Customer berhasil diperbarui.')
      } else {
        await api.post('/customers', data)
        toast.success('Customer berhasil ditambahkan.')
      }
      onSuccess()
    } catch (err: any) {
      const serverErrors = err.response?.data?.errors
      if (serverErrors) {
        Object.entries(serverErrors).forEach(([key, msgs]: any) => {
          setError(key as any, { message: msgs[0] })
        })
      } else {
        toast.error(err.response?.data?.message || 'Terjadi kesalahan.')
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Nama"
        required
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Email"
          type="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Select
          label="Status"
          options={[
            { value: 'active', label: 'Aktif' },
            { value: 'inactive', label: 'Nonaktif' },
          ]}
          error={errors.status?.message}
          {...register('status')}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Telepon"
          type="tel"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Input
          label="WhatsApp"
          type="tel"
          error={errors.whatsapp?.message}
          {...register('whatsapp')}
        />
      </div>
      <Textarea
        label="Alamat"
        error={errors.address?.message}
        {...register('address')}
      />
      <Textarea
        label="Catatan"
        rows={2}
        error={errors.notes?.message}
        {...register('notes')}
      />
      <Input
        label={isEdit ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password Portal Customer'}
        type="password"
        placeholder="Min. 6 karakter"
        error={errors.password?.message}
        {...register('password')}
      />

      <div className="flex justify-end gap-3 pt-2">
        <Button type="submit" loading={isSubmitting}>
          {isEdit ? 'Simpan Perubahan' : 'Tambah Customer'}
        </Button>
      </div>
    </form>
  )
}
