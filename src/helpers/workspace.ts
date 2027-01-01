import { ContextFile } from "../panel/types"

export const getWorkspaceFolders = () =>
   window.addedFolder?.map(folder => folder.url) ?? []

export const getActiveFiles = () => {
   const workspaceFolders = getWorkspaceFolders()

   return (window.editorManager?.files ?? [])
      .map((file: Acode.EditorFile): ContextFile | null => {
         const newFile: ContextFile = {
            id: file.id,
            filename: file.filename,
            previewName: file.filename,
            previewUri: file.filename,
            location: file.location,
            uri: file.uri
         }

         // --- Firstly check if the active file is under the workspace, then use relative path for filename ---
         for (const folder of workspaceFolders) {
            if (file.location?.startsWith(folder)) {
               const relative = file.location
                  .slice(folder.length)
                  .replace(/^\/+/, '')
               const directory = relative.split('/').slice(0, -1).join('/')

               newFile.previewName = directory
                  ? file.filename + ' /' + directory
                  : file.filename
               newFile.previewUri = relative
            }
         }

         return newFile.location ? newFile : null
      })
      .filter(item => item != null)
}
