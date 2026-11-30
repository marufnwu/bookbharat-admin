import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Button, Input, LoadingSpinner, Select } from '../../components';
import { seoAgentApi } from '../../api/seoAgent';
import { toast } from '../../utils/toast';
import { WorkspaceError } from './WorkspaceLayout';

const types = [
  { value: 'product', label: 'Product' }, { value: 'category', label: 'Category' },
  { value: 'author', label: 'Author' }, { value: 'page', label: 'Page' },
];

export default function ProtectedProducts() {
  const client = useQueryClient();
  const [type, setType] = useState('product');
  const [id, setId] = useState('');
  const [reason, setReason] = useState('');
  const query = useQuery({ queryKey: ['seo-agent-protected'], queryFn: seoAgentApi.protectedEntities });
  const refresh = () => {
    client.invalidateQueries({ queryKey: ['seo-agent-protected'] });
    client.invalidateQueries({ queryKey: ['seo-agent-dashboard'] });
  };
  const add = useMutation({
    mutationFn: () => seoAgentApi.addProtectedEntity({ entity_type: type, entity_id: Number(id), reason: reason.trim() || undefined }),
    onSuccess: () => { setId(''); setReason(''); refresh(); toast.success('Protection added'); },
    onError: (error: any) => toast.error(error?.response?.data?.message || 'Could not add protection'),
  });
  const remove = useMutation({
    mutationFn: seoAgentApi.removeProtectedEntity,
    onSuccess: () => { refresh(); toast.success('Protection removed'); },
    onError: (error: any) => toast.error(error?.response?.data?.message || 'Could not remove protection'),
  });

  return (
    <div className="space-y-4 border-t border-gray-100 p-4 sm:px-6">
      <p className="text-sm text-gray-600">Protected items require approval before the agent applies changes.</p>
      <form className="grid items-end gap-3 lg:grid-cols-[minmax(0,10rem)_minmax(0,8rem)_minmax(0,1fr)_auto]"
        onSubmit={event => { event.preventDefault(); if (Number(id) > 0 && !add.isPending) add.mutate(); }}>
        <Select label="Item type" options={types} value={type} onChange={event => setType(event.target.value)} />
        <Input label="Item ID" type="number" min={1} step={1} required value={id} onChange={event => setId(event.target.value)} />
        <Input label="Reason (optional)" value={reason} maxLength={255} onChange={event => setReason(event.target.value)} />
        <Button type="submit" variant="outline" disabled={!id} loading={add.isPending} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Add protection</Button>
      </form>
      {query.isLoading ? <LoadingSpinner /> : query.isError ? <WorkspaceError retry={() => query.refetch()} /> :
        !query.data?.length ? <p className="text-sm text-gray-500">No items are protected.</p> :
        <ul className="divide-y divide-gray-100">
          {query.data.map(item => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium capitalize text-gray-900">{item.entity_type} #{item.entity_id}</p>
                <p className="break-words text-gray-500">{item.reason || item.source}</p>
              </div>
              <Button type="button" size="sm" variant="outline" disabled={remove.isPending} onClick={() => remove.mutate(item.id)}
                aria-label={`Remove protection for ${item.entity_type} ${item.entity_id}`}>Remove</Button>
            </li>
          ))}
        </ul>}
    </div>
  );
}
