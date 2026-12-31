import type { ToolRegistry } from './toolRegistry.ts';
import type { AgentRole } from './types.ts';

export interface RoleCapabilityEntry {
  role: AgentRole;
  allowedToolNames: string[];
  sideEffectingCount: number;
}

const ALL_ROLES: AgentRole[] = ['read_only', 'operator', 'finance_approver', 'admin'];

export function buildRoleCapabilityMatrix(registry: ToolRegistry): RoleCapabilityEntry[] {
  const tools = registry.list();
  return ALL_ROLES.map((role) => {
    const allowed = tools.filter((t) => t.requiredRoles.includes(role));
    return {
      role,
      allowedToolNames: allowed.map((t) => t.name),
      sideEffectingCount: allowed.filter((t) => t.sideEffecting).length,
    };
  });
}
