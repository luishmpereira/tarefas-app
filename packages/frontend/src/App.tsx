import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ElementType,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  X,
  Plus,
  ListTodo,
  Star,
  User,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  MessageCircle,
  Phone,
  FileText,
  Users,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Search,
  Notebook,
  Lock,
  LogOut
} from "lucide-react";
import "./index.css";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { usePeople, type Person, useUpdatePerson } from "./hooks/usePeople";
import { useTasks, useAllTasks, useCreateTask, type Task } from "./hooks/useTasks";
import { DataTable } from "./components/data-table";
import { createColumnHelper, type ColumnDef, type PaginationState, type RowSelectionState } from "@tanstack/react-table";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "text";
  icon?: ElementType;
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ElementType;
}

interface AvatarProps {
  initials?: string;
  src?: string;
  fallbackIcon?: ElementType;
  className?: string;
}

interface RatingProps {
  max?: number;
  current?: number;
}

const Button = ({
  children,
  variant = "primary",
  icon: Icon,
  className = "",
  ...props
}: ButtonProps) => {
  const baseStyles =
    "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors";
  const variants = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700",
    secondary: "bg-gray-100 text-gray-700 hover:bg-gray-200",
    ghost: "text-indigo-600 hover:bg-indigo-50",
    text: "text-gray-600 hover:text-gray-900",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
};

const Input = ({ icon: Icon, className = "", ...props }: InputProps) => {
  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        className="w-full pl-4 pr-10 py-2 bg-gray-100 border-transparent rounded-md text-sm focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
        {...props}
      />
      {Icon && <Icon size={16} className="absolute right-3 text-indigo-500" />}
    </div>
  );
};

const Avatar = ({
  initials,
  src,
  fallbackIcon: Icon = User,
  className = "",
}: AvatarProps) => {
  return (
    <div
      className={`flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 shrink-0 ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt="Avatar"
          className="w-full h-full rounded-full object-cover"
        />
      ) : initials ? (
        <span className="text-xs font-bold">{initials}</span>
      ) : (
        <Icon size={16} />
      )}
    </div>
  );
};

const Rating = ({ max = 5, current = 0 }: RatingProps) => {
  return (
    <div className="flex gap-1">
      {[...Array(max)].map((_, i) => (
        <Star
          key={i}
          size={16}
          className={
            i < current ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
          }
        />
      ))}
    </div>
  );
};

const TaskSubTable = ({ personId }: { personId: number }) => {
  const { data: tasks, isLoading, isError } = useTasks(personId, true);

  if (isLoading) return <div className="p-4 text-sm text-gray-500">Carregando tarefas...</div>;
  if (isError) return <div className="p-4 text-sm text-red-500">Erro ao carregar tarefas.</div>;
  if (!tasks || tasks.length === 0) return <div className="p-4 text-sm text-gray-500">Nenhuma tarefa encontrada.</div>;

  return (
    <div className="p-4 bg-gray-50/80 pl-16">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">Tarefas Relacionadas ({tasks.length})</h3>
      <div className="border border-gray-200 rounded-md overflow-hidden bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-2 text-left font-medium text-gray-500">Descrição</th>
              <th className="px-4 py-2 text-left font-medium text-gray-500">Tipo</th>
              <th className="px-4 py-2 text-left font-medium text-gray-500">Data</th>
              <th className="px-4 py-2 text-left font-medium text-gray-500">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {tasks.map(task => (
              <tr key={task.id} className="hover:bg-gray-50">
                <td className="px-4 py-2 max-w-md truncate" title={task.text}>{task.text || "Sem descrição"}</td>
                <td className="px-4 py-2"><span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-700">{task.type}</span></td>
                <td className="px-4 py-2 text-gray-500">
                  {task.createdAt ? new Date(task.createdAt).toLocaleDateString() : "N/A"}
                </td>
                <td className="px-4 py-2">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${task.finishedAt ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {task.finishedAt ? "Concluído" : "Pendente"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}; const AllTasksDialog = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const { data: response, isLoading, isError } = useAllTasks(pagination.pageIndex + 1, isOpen);

  const tasks = response?.data || [];
  const totalCount = response?.meta.totalCount || 0;

  const columnHelper = createColumnHelper<Task>();
  const columns = useMemo(
    () => [
      columnHelper.accessor("text", {
        header: "Descrição",
        cell: (info) => (
          <span className="truncate max-w-xs block" title={info.getValue()}>
            {info.getValue() || "Sem descrição"}
          </span>
        ),
      }),
      columnHelper.accessor("type", {
        header: "Tipo",
        cell: (info) => (
          <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-700">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor((row) => row.person?.name || row.deal?.title, {
        id: "target",
        header: "Pessoa / Oportunidade",
        cell: (info) => <span className="text-gray-500">{info.getValue() || "-"}</span>,
      }),
      columnHelper.accessor("dueDate", {
        header: "Prazo",
        cell: (info) => {
          const value = info.getValue();
          return (
            <span className="text-gray-500 whitespace-nowrap">
              {value ? new Date(value).toLocaleDateString() : "-"}
            </span>
          );
        },
      }),
      columnHelper.accessor("finishedAt", {
        header: "Status",
        cell: (info) => {
          const isFinished = !!info.getValue();
          return (
            <span
              className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${isFinished ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                }`}
            >
              {isFinished ? "Concluído" : "Pendente"}
            </span>
          );
        },
      }),
    ],
    []
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">Todas as Tarefas</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded text-gray-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto flex-1">
          {isError ? (
            <div className="text-sm text-red-500 text-center py-8">Erro ao carregar tarefas.</div>
          ) : (
            <DataTable<Task>
              columns={columns}
              data={tasks}
              isLoading={isLoading}
              pagination={pagination}
              onPaginationChange={setPagination}
              totalCount={totalCount}
              hasNextPage={!!response?.links?.next}
              getRowId={(row) => String((row as any).id)}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const CreateTaskDialog = ({
  isOpen,
  onClose,
  selectedPeople
}: {
  isOpen: boolean;
  onClose: () => void;
  selectedPeople: Person[]
}) => {
  const [taskType, setTaskType] = useState<'LIGACAO' | 'WHATSAPP' | ''>('LIGACAO');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));

  const [isSaving, setIsSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentPersonName, setCurrentPersonName] = useState('');

  const createTaskMutation = useCreateTask();

  const handleSave = async () => {
    if (!description.trim()) return;

    setIsSaving(true);
    setProgress(0);

    for (let i = 0; i < selectedPeople.length; i++) {
      const person = selectedPeople[i];
      if (!person) continue;

      setCurrentPersonName(person.name);

      const payload = {
        text: description,
        type: taskType as any,
        due_date: `${date}T${time}:00Z`,
        assigned_users: person.ownerUser ? [person.ownerUser.id] : []
      };

      try {
        await createTaskMutation.mutateAsync({
          personId: person.id,
          payload
        });
      } catch (error) {
        console.error(`Erro ao criar tarefa para ${person.name}:`, error);
      }

      const nextProgress = Math.round(((i + 1) / selectedPeople.length) * 100);
      setProgress(nextProgress);

      if (i < selectedPeople.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }

    setIsSaving(false);
    onClose();
    // Reset form
    setDescription('');
    setTaskType('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-900">Nova Tarefa para {selectedPeople.length} {selectedPeople.length === 1 ? 'pessoa' : 'pessoas'}</h2>
          {!isSaving && (
            <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded text-gray-500 transition-colors">
              <X size={20} />
            </button>
          )}
        </div>

        <div className="p-6 space-y-6">
          {isSaving ? (
            <div className="py-10 flex flex-col items-center justify-center space-y-4">
              <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
              <div className="text-center">
                <p className="font-medium text-gray-900">Salvando tarefas...</p>
                <p className="text-sm text-gray-500">Processando: {currentPersonName}</p>
              </div>
              <div className="w-full max-w-md bg-gray-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-indigo-600 h-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 font-medium">{progress}% concluído</p>
            </div>
          ) : (
            <>
              {/* Task Type Tabs */}
              <div className="flex border-b border-gray-100">
                <button
                  onClick={() => setTaskType('LIGACAO')}
                  className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors border-b-2 ${taskType === 'LIGACAO'
                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  <Phone size={16} />
                  Ligação
                </button>
                <button
                  onClick={() => setTaskType('WHATSAPP')}
                  className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors border-b-2 ${taskType === 'WHATSAPP'
                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  <MessageCircle size={16} />
                  WhatsApp
                </button>
                <button
                  onClick={() => setTaskType('')}
                  className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors border-b-2 ${taskType === ''
                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  <Notebook size={16} />
                  Tarefa
                </button>
              </div>

              {/* Description Textarea */}
              <div className="relative">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="O que foi feito e qual o próximo passo?"
                  className="w-full min-h-[120px] p-4 text-gray-900 border border-indigo-100 rounded-lg focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 outline-none transition-all resize-none placeholder:text-gray-400"
                />
                <button className="absolute bottom-3 right-3 text-indigo-600 text-sm font-semibold hover:underline flex items-center gap-1">
                  + Modelos
                </button>
              </div>

              {/* Footer Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Prazo</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all font-medium text-gray-700"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Horário</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all font-medium text-gray-700"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {!isSaving && (
          <div className="p-4 border-t border-gray-200 bg-gray-50/50 flex justify-between items-center">
            <button className="flex items-center gap-2 px-4 py-2 border border-indigo-600 text-indigo-600 rounded-md text-sm font-bold hover:bg-indigo-50 transition-colors">
              <Plus size={16} />
              Adicionar anexo
            </button>
            <div className="flex items-center gap-4">
              <button
                onClick={onClose}
                className="text-gray-500 text-sm font-bold hover:text-gray-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={!description.trim()}
                className="px-6 py-2 bg-indigo-600 text-white rounded-md text-sm font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md active:scale-95"
              >
                Salvar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const AssignRoleDialog = ({
  isOpen,
  onClose,
  selectedPeople
}: {
  isOpen: boolean;
  onClose: () => void;
  selectedPeople: Person[]
}) => {
  const [roleName, setRoleName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentPersonName, setCurrentPersonName] = useState('');

  const updatePersonMutation = useUpdatePerson();

  const handleSave = async () => {
    if (!roleName.trim()) return;

    setIsSaving(true);
    setProgress(0);

    for (let i = 0; i < selectedPeople.length; i++) {
      const person = selectedPeople[i];
      if (!person) continue;

      setCurrentPersonName(person.name);

      try {
        await updatePersonMutation.mutateAsync({
          id: person.id,
          payload: { role: roleName }
        });
      } catch (error) {
        console.error(`Erro ao atualizar grupo para ${person.name}:`, error);
      }

      const nextProgress = Math.round(((i + 1) / selectedPeople.length) * 100);
      setProgress(nextProgress);

      if (i < selectedPeople.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }

    setIsSaving(false);
    onClose();
    setRoleName('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-900">Atribuir Grupo</h2>
          {!isSaving && (
            <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded text-gray-500 transition-colors">
              <X size={20} />
            </button>
          )}
        </div>

        <div className="p-6 space-y-6">
          {isSaving ? (
            <div className="py-10 flex flex-col items-center justify-center space-y-4">
              <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
              <div className="text-center">
                <p className="font-medium text-gray-900">Atualizando grupos...</p>
                <p className="text-sm text-gray-500">Processando: {currentPersonName}</p>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-indigo-600 h-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 font-medium">{progress}% concluído</p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Informe o nome do grupo para as <strong>{selectedPeople.length}</strong> pessoas selecionadas.
              </p>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Nome do Grupo</label>
                <Input
                  icon={Users}
                  placeholder="Ex: Decisores, Leads, etc."
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
          )}
        </div>

        {!isSaving && (
          <div className="p-4 border-t border-gray-200 bg-gray-50/50 flex justify-end items-center gap-4">
            <button
              onClick={onClose}
              className="text-gray-500 text-sm font-bold hover:text-gray-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={!roleName.trim()}
              className="px-6 py-2 bg-indigo-600 text-white rounded-md text-sm font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md active:scale-95"
            >
              Confirmar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = localStorage.getItem("isAuthenticated") === "true";
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const Login = () => {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        localStorage.setItem("isAuthenticated", "true");
        navigate("/", { replace: true });
      } else {
        setError(data.error || "Usuário ou senha inválidos");
      }
    } catch (err) {
      setError("Erro ao conectar com o servidor");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 font-sans">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg border border-gray-100 animate-in fade-in zoom-in duration-300">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-4">
            <Lock size={24} />
          </div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Acesso ao Sistema</h2>
          <p className="mt-2 text-sm text-gray-500">Entre com suas credenciais para continuar</p>
        </div>
        <form className="mt-8 space-y-5" onSubmit={handleLogin}>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider ml-1">Usuário</label>
              <Input
                type="text"
                required
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder="Seu usuário"
                icon={User}
                autoFocus
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider ml-1">Senha</label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="********"
                icon={Lock}
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-500 bg-red-50 p-3 rounded-md animate-in slide-in-from-top-2 duration-200">
              <AlertCircle size={16} />
              <p className="text-xs font-semibold">{error}</p>
            </div>
          )}

          <Button type="submit" className="w-full justify-center py-3 shadow-md active:scale-[0.98] transition-all">
            Entrar no Sistema
          </Button>
        </form>
        <p className="text-center text-xs text-gray-400 mt-4">
          Esqueceu sua senha? Entre em contato com o suporte.
        </p>
      </div>
    </div>
  );
};

export function Dashboard() {
  const navigate = useNavigate();
  const handleLogout = () => {
    localStorage.removeItem("isAuthenticated");
    navigate("/login", { replace: true });
  };

  const columnHelper = createColumnHelper<Person>();

  const columns = useMemo(
    () =>
      [
        columnHelper.display({
          id: "expander",
          header: () => null,
          cell: ({ row }) => (
            row.getCanExpand() ? (
              <button
                {...{
                  onClick: row.getToggleExpandedHandler(),
                  style: { cursor: 'pointer' },
                }}
                className="p-1 rounded hover:bg-gray-100 text-gray-500"
              >
                {row.getIsExpanded() ? "▼" : "▶"}
              </button>
            ) : null
          ),
        }),
        columnHelper.accessor("name", {
          header: "Nome",
          cell: (info) => (
            <div className="flex items-center gap-3">
              <Avatar src={info.row.original.avatar || undefined} />
              <span className="font-semibold text-gray-900">
                {info.getValue()}
              </span>
            </div>
          ),
        }),
        columnHelper.accessor("organization", {
          header: "Empresa",
          cell: (info) => (
            <span className="text-gray-500">
              {info.row.original.organization?.name || "Indefinido"}
            </span>
          ),
        }),
        columnHelper.accessor("role", {
          header: "Grupo",
          cell: (info) => (
            <span className="text-gray-500">
              {info.getValue() || "-"}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.category?.name, {
          id: "category",
          header: "Categoria",
          cell: (info) => (
            <span className="text-gray-500">
              {info.getValue() || "Indefinido"}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.ownerUser?.name, {
          id: "owner",
          header: "Responsável",
          cell: (info) => {
            const name = info.getValue() || "Indefinido";
            const initials =
              name !== "Indefinido" ? name.substring(0, 2).toUpperCase() : "--";
            return (
              <div className="flex items-center gap-2">
                <Avatar
                  initials={initials}
                  className="bg-slate-600 text-white w-6 h-6 text-[10px]"
                />
                <span className="truncate max-w-50" title={name}>
                  {name}
                </span>
              </div>
            );
          },
        }),
        columnHelper.accessor(
          (row) => row.contact?.mobile || row.contact?.work,
          {
            id: "phone",
            header: "Telefone",
            enableSorting: false,
            cell: (info) => (
              <span className="text-gray-500">
                {info.getValue() || "Indefinido"}
              </span>
            ),
          },
        ),
        columnHelper.accessor("ranking", {
          header: "Ranking",
          cell: (info) => <Rating current={info.getValue()} />,
        }),
      ] as ColumnDef<Person>[],
    [columnHelper],
  );
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [tasksDialogOpen, setTasksDialogOpen] = useState(false);
  const [createTaskDialogOpen, setCreateTaskDialogOpen] = useState(false);
  const [assignRoleDialogOpen, setAssignRoleDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleSearch, setRoleSearch] = useState("");
  const [debouncedRoleSearch, setDebouncedRoleSearch] = useState("");

  // Debounce logic
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPagination(prev => ({ ...prev, pageIndex: 0 })); // Reset pagination on search
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRoleSearch(roleSearch);
      setPagination(prev => ({ ...prev, pageIndex: 0 })); // Reset pagination on search
    }, 500);

    return () => clearTimeout(timer);
  }, [roleSearch]);

  const { data: response, isLoading, isError } = usePeople(
    pagination.pageIndex + 1,
    debouncedSearch,
    debouncedRoleSearch
  );
  const totalCount = response?.meta.totalCount || 0;
  const pageCount = Math.ceil(totalCount / pagination.pageSize);

  const people = response?.data || [];

  if (isLoading)
    return <div className="p-6 text-gray-500">Carregando contatos...</div>;
  if (isError)
    return <div className="p-6 text-red-500">Erro ao carregar dados.</div>;

  return (
    <div className="min-h-screen bg-white text-gray-800 p-6 font-sans">
      <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Pessoas</h1>
            <p className="text-sm text-gray-500 mt-1">Gerencie a lista de contatos e suas informações.</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 p-2 px-3 text-sm font-semibold text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-all group"
            title="Sair do sistema"
          >
            <LogOut size={18} className="transition-transform group-hover:-translate-x-0.5" />
            Sair
          </button>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Input
            icon={Search}
            placeholder="Buscar por nome..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full sm:w-60"
          />
          <Input
            icon={Users}
            placeholder="Buscar por grupo..."
            value={roleSearch}
            onChange={(e) => setRoleSearch(e.target.value)}
            className="w-full sm:w-60"
          />
          <Button icon={ListTodo} variant="secondary" onClick={() => setTasksDialogOpen(true)}>
            Ver Tarefas
          </Button>
          <Button
            icon={Users}
            variant="secondary"
            disabled={Object.keys(rowSelection).length === 0}
            onClick={() => setAssignRoleDialogOpen(true)}
          >
            Atribuir Grupo
          </Button>
          <Button
            icon={Plus}
            disabled={Object.keys(rowSelection).length === 0}
            onClick={() => setCreateTaskDialogOpen(true)}
          >
            Nova Tarefa
          </Button>
        </div>
      </div>

      <DataTable<Person>
        columns={columns}
        data={response?.data || []}
        isLoading={isLoading}
        pagination={pagination}
        onPaginationChange={setPagination}
        totalCount={totalCount}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        getRowId={(row) => String((row as any).id)}
        getRowCanExpand={() => true}
        renderSubComponent={({ row }) => <TaskSubTable personId={row.original.id} />}
      />

      <AllTasksDialog isOpen={tasksDialogOpen} onClose={() => setTasksDialogOpen(false)} />

      <CreateTaskDialog
        isOpen={createTaskDialogOpen}
        onClose={() => {
          setCreateTaskDialogOpen(false);
          setRowSelection({}); // Clear selection after save/cancel
        }}
        selectedPeople={people.filter(p => rowSelection[String(p.id)])}
      />

      <AssignRoleDialog
        isOpen={assignRoleDialogOpen}
        onClose={() => {
          setAssignRoleDialogOpen(false);
          setRowSelection({}); // Clear selection after save/cancel
        }}
        selectedPeople={people.filter(p => rowSelection[String(p.id)])}
      />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
