from typing import List
from fastapi import APIRouter, HTTPException ,Response
from pydantic import BaseModel, ConfigDict , Field
from . import database


router = APIRouter(prefix="/api/tasks")

class TaskInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    title: str = Field(default="", min_length=5,max_length=100)
    description: str = Field(default="", max_length=1000)
    completed:bool = False


class Task(TaskInput):
    id: int

def found(value):
    if value is None:
        raise HTTPException(status_code=404, detail="task not found")
    return value

@router.get("",response_model=List[Task])
def list_task():
    return database.list_all()

@router.get("/{id}",response_model=Task)
def get_task(id:int):
    return found(database.get(id))

@router.post("", response_model=Task)
def create_task(task: TaskInput):
    return database.create(task.model_dump())

@router.put("/{id}", response_model=Task)
def update_task(id:int, task :TaskInput):
    return found(database.update(id,task.model_dump()))

@router.delete("/{id}",response_model=Task)
def delete_task(id:int):
    if not database.delete(id):
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)