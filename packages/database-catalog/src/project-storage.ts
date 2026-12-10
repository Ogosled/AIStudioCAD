import {
  NetlistSchema,
  PanelConfigSchema,
  PanelLayoutSchema,
  type Netlist,
  type PanelConfig,
  type PanelLayout,
} from '@cad/shared-schemas';

export interface CadProjectFile {
  formatVersion: '1.0.0';
  projectName: string;
  author: string;
  updatedAt: string;
  netlist: Netlist;
  panelConfig: PanelConfig;
  panelLayout?: PanelLayout;
  lightingProject?: unknown;
}

export class ProjectStorageManager {
  private memoryProjects: Map<string, CadProjectFile> = new Map();

  public serializeProject(project: CadProjectFile): string {
    return JSON.stringify(project, null, 2);
  }

  public deserializeProject(rawJson: string): CadProjectFile {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    return {
      formatVersion: '1.0.0',
      projectName: String(parsed.projectName || 'Proyecto CAD'),
      author: String(parsed.author || 'Ingeniero proyectista'),
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
      netlist: NetlistSchema.parse(parsed.netlist),
      panelConfig: PanelConfigSchema.parse(parsed.panelConfig || {}),
      panelLayout: parsed.panelLayout ? PanelLayoutSchema.parse(parsed.panelLayout) : undefined,
      ...(parsed.lightingProject !== undefined ? { lightingProject: parsed.lightingProject } : {}),
    };
  }

  public saveToMemory(key: string, project: CadProjectFile): void {
    this.memoryProjects.set(key, project);
  }

  public loadFromMemory(key: string): CadProjectFile | undefined {
    return this.memoryProjects.get(key);
  }

  public createProjectSnapshot(
    projectName: string,
    netlist: Netlist,
    panelConfig?: Partial<PanelConfig>,
    panelLayout?: PanelLayout,
    lightingProject?: unknown
  ): CadProjectFile {
    return {
      formatVersion: '1.0.0',
      projectName,
      author: 'CAD Eléctrico Local-First',
      updatedAt: new Date().toISOString(),
      netlist: NetlistSchema.parse(netlist),
      panelConfig: PanelConfigSchema.parse(panelConfig || {}),
      panelLayout: panelLayout ? PanelLayoutSchema.parse(panelLayout) : undefined,
      ...(lightingProject !== undefined ? { lightingProject } : {}),
    };
  }
}

export const projectStorage = new ProjectStorageManager();
