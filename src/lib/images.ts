import { invoke } from "@tauri-apps/api/core";
import { convertFileSrc } from "@tauri-apps/api/core";

function toSnakeCase(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function getExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.substring(dot) : "";
}

export async function saveImagesToAppData(
  cyoaId: number,
  groupName: string,
  files: { file: File; position: number }[]
): Promise<{ filename: string; position: number }[]> {
  const snakeName = toSnakeCase(groupName);
  const pages: { filename: string; position: number }[] = [];

  for (const { file, position } of files) {
    const ext = getExtension(file.name);
    const filename = `${snakeName}_${position}${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    await invoke("save_image", {
      cyoaId,
      filename,
      data: Array.from(bytes),
    });

    pages.push({ filename, position });
  }

  return pages;
}

export async function getImageUrl(
  cyoaId: number,
  filename: string
): Promise<string> {
  const path = await invoke<string>("get_image_path", { cyoaId, filename });
  return convertFileSrc(path);
}

export async function deleteImage(
  cyoaId: number,
  filename: string
): Promise<void> {
  await invoke("delete_image", { cyoaId, filename });
}

export async function deleteCyoaImages(cyoaId: number): Promise<void> {
  await invoke("delete_cyoa_images", { cyoaId });
}
